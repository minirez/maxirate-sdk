import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { MAXIRATE_MCP_TOOLS, MCP_SERVER_INFO, handleMcpMessage } from '../src/server.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BIN_PATH = path.resolve(__dirname, '../bin/maxirate-mcp.mjs')

describe('@maxirez/maxirate-mcp stdio server', () => {
  const mockClient = {
    searchProperties: async args => ({ items: [{ propertyId: 'p1', q: args.q }], pagination: { total: 1 } }),
    getLiveRates: async args => ({ property: { propertyId: args.propertyId }, summary: { pricedChannels: 2 } }),
    listDestinations: async () => ({ items: [{ slug: 'antalya-belek' }] }),
    getDestinationIndex: async (slug, query) => ({ destination: { slug }, query }),
    getQuota: async () => ({ used: 10, limit: 500 }),
    createBatch: async args => ({ batchId: 'mrb_1', itemCount: args.items.length }),
    getRateHistory: async args => [{ hotelId: args.hotelId, days: args.days || 90 }],
    decomposePackage: async args => ({ netHotelTotal: args.packageTotal - 600 })
  }

  it('handles initialize, notifications, ping, and tools/list', async () => {
    const initRes = await handleMcpMessage({ jsonrpc: '2.0', id: 1, method: 'initialize' }, mockClient)
    assert.equal(initRes.result.serverInfo.name, '@maxirez/maxirate-mcp')

    const notifRes = await handleMcpMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }, mockClient)
    assert.equal(notifRes, null)

    const pingRes = await handleMcpMessage({ jsonrpc: '2.0', id: 2, method: 'ping' }, mockClient)
    assert.deepEqual(pingRes.result, {})

    const listRes = await handleMcpMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' }, mockClient)
    assert.equal(listRes.result.tools.length, MAXIRATE_MCP_TOOLS.length)
    assert.equal(listRes.result.tools.length, 8)
  })

  it('executes tool calls and reports unknown tools cleanly', async () => {
    const call1 = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 10,
        method: 'tools/call',
        params: { name: 'maxirate_search_properties', arguments: { q: 'Belek' } }
      },
      mockClient
    )
    assert.equal(call1.result.structuredContent.items[0].q, 'Belek')

    const call2 = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 11,
        method: 'tools/call',
        params: { name: 'maxirate_destination_index', arguments: { areaSlug: 'antalya-belek', nights: 7 } }
      },
      mockClient
    )
    assert.deepEqual(call2.result.structuredContent, {
      destination: { slug: 'antalya-belek' },
      query: { nights: 7 }
    })

    const v2Batch = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 13,
        method: 'tools/call',
        params: { name: 'maxirate_create_batch', arguments: { items: [{ hotelId: 'h1' }] } }
      },
      mockClient
    )
    assert.equal(v2Batch.result.structuredContent.batchId, 'mrb_1')

    const v2Hist = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 14,
        method: 'tools/call',
        params: { name: 'maxirate_rate_history', arguments: { hotelId: 'h1', days: 365 } }
      },
      mockClient
    )
    assert.equal(v2Hist.result.structuredContent[0].days, 365)

    const v2Decomp = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 15,
        method: 'tools/call',
        params: {
          name: 'maxirate_decompose_package',
          arguments: { origin: 'FRA', destination: 'AYT', checkIn: '2027-07-01', packageTotal: 2000 }
        }
      },
      mockClient
    )
    assert.equal(v2Decomp.result.structuredContent.netHotelTotal, 1400)

    const unknown = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 12,
        method: 'tools/call',
        params: { name: 'nonexistent_tool', arguments: {} }
      },
      mockClient
    )
    assert.equal(unknown.error.code, -32602)
  })

  it('supports keyless introspection when client is null', async () => {
    const initRes = await handleMcpMessage({ jsonrpc: '2.0', id: 20, method: 'initialize' }, null)
    assert.equal(initRes.result.serverInfo.name, '@maxirez/maxirate-mcp')

    const listRes = await handleMcpMessage({ jsonrpc: '2.0', id: 21, method: 'tools/list' }, null)
    assert.equal(listRes.result.tools.length, 8)

    const unknown = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 22,
        method: 'tools/call',
        params: { name: 'nonexistent_tool', arguments: {} }
      },
      null
    )
    assert.equal(unknown.error.code, -32602)

    const callRes = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 23,
        method: 'tools/call',
        params: { name: 'maxirate_quota', arguments: {} }
      },
      null
    )
    assert.equal(callRes.result.isError, true)
    assert.match(callRes.result.content[0].text, /MAXIRATE_API_KEY/)
  })

  it('starts stdio binary cleanly without MAXIRATE_API_KEY and answers initialize + tools/list', async () => {
    const env = { ...process.env }
    delete env.MAXIRATE_API_KEY
    const child = spawn(process.execPath, [BIN_PATH], {
      env,
      stdio: ['pipe', 'pipe', 'pipe']
    })

    const rl = readline.createInterface({ input: child.stdout, crlfDelay: Infinity })
    const responses = []
    let stderrOutput = ''
    child.stderr.on('data', chunk => {
      stderrOutput += chunk.toString()
    })

    let timer
    const done = new Promise((resolve, reject) => {
      timer = setTimeout(
        () => reject(new Error(`Timed out waiting for stdio MCP responses (stderr: ${stderrOutput})`)),
        5000
      )
      rl.on('line', line => {
        try {
          responses.push(JSON.parse(line))
        } catch (err) {
          clearTimeout(timer)
          reject(err)
          return
        }
        if (responses.length >= 2) {
          clearTimeout(timer)
          resolve()
        }
      })
      child.on('error', err => {
        clearTimeout(timer)
        reject(err)
      })
      child.on('exit', code => {
        if (responses.length < 2) {
          clearTimeout(timer)
          reject(new Error(`stdio MCP exited early with code ${code} (stderr: ${stderrOutput})`))
        }
      })
    })

    try {
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' })}\n`)
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' })}\n`)
      await done
    } finally {
      clearTimeout(timer)
      rl.close()
      child.stdin.end()
      if (child.exitCode === null) child.kill()
    }

    assert.equal(responses[0].id, 1)
    assert.equal(responses[0].result.serverInfo.name, '@maxirez/maxirate-mcp')
    assert.equal(responses[1].id, 2)
    assert.equal(responses[1].result.tools.length, 8)
  })

  it('keeps server.json aligned with package.json and runtime serverInfo', () => {
    const pkgPath = path.resolve(__dirname, '../package.json')
    const serverJsonPath = path.resolve(__dirname, '../../../server.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
    const serverJson = JSON.parse(fs.readFileSync(serverJsonPath, 'utf8'))

    assert.equal(serverJson.name, pkg.mcpName)
    assert.equal(serverJson.version, pkg.version)
    assert.equal(MCP_SERVER_INFO.version, pkg.version)
    assert.equal(serverJson.packages[0].identifier, pkg.name)
    assert.equal(serverJson.packages[0].version, pkg.version)
    assert.equal(serverJson.packages[0].transport.type, 'stdio')
    assert.ok(serverJson.title.length > 0 && serverJson.title.length <= 100)
    assert.ok(serverJson.description.length > 0 && serverJson.description.length <= 100)
  })
})
