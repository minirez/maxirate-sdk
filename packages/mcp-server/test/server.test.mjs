import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { MAXIRATE_MCP_TOOLS, handleMcpMessage } from '../src/server.mjs'

describe('@maxirez/maxirate-mcp stdio server', () => {
  const mockClient = {
    searchProperties: async args => ({ items: [{ propertyId: 'p1', q: args.q }], pagination: { total: 1 } }),
    getLiveRates: async args => ({ property: { propertyId: args.propertyId }, summary: { pricedChannels: 2 } }),
    listDestinations: async () => ({ items: [{ slug: 'antalya-belek' }] }),
    getDestinationIndex: async (slug, query) => ({ destination: { slug }, query }),
    getQuota: async () => ({ used: 10, limit: 500 })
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
    assert.equal(listRes.result.tools.length, 5)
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
})
