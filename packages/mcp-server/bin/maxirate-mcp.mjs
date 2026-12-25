#!/usr/bin/env node
import readline from 'node:readline'
import { MaxiRateClient } from '@maxirez/maxirate-sdk'
import { handleMcpMessage } from '../src/server.mjs'

const apiKey = String(process.env.MAXIRATE_API_KEY || '').trim()
const client = apiKey
  ? new MaxiRateClient({
      apiKey,
      baseUrl: process.env.MAXIRATE_BASE_URL || 'https://api.maxirez.com'
    })
  : null

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity
})

rl.on('line', async line => {
  const trimmed = line.trim()
  if (!trimmed) return
  let parsed
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    process.stdout.write(
      `${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })}\n`
    )
    return
  }

  const response = await handleMcpMessage(parsed, client)
  if (response !== null) {
    process.stdout.write(`${JSON.stringify(response)}\n`)
  }
})
