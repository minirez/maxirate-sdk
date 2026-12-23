/**
 * Thin Apify Actor proxy template for MaxiRate Hospitality Data API v1.1.
 * No browser automation or scraping logic runs here — all data comes from
 * `https://api.maxirez.com/api/v1/maxirate/*`.
 */

import { MaxiRateClient } from '../../../packages/sdk-ts/src/client.mjs'

async function readInput() {
  if (process.env.APIFY_INPUT) {
    return JSON.parse(process.env.APIFY_INPUT)
  }
  const chunks = []
  for await (const chunk of process.stdin) {
    chunks.push(chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  return raw ? JSON.parse(raw) : {}
}

async function main() {
  const input = await readInput()
  const apiKey = String(input.apiKey || process.env.MAXIRATE_API_KEY || '').trim()
  if (!apiKey) {
    throw new Error('Missing apiKey input or MAXIRATE_API_KEY environment variable')
  }

  const client = new MaxiRateClient({
    apiKey,
    baseUrl: input.baseUrl || process.env.MAXIRATE_BASE_URL || 'https://api.maxirez.com'
  })

  const mode = String(input.mode || 'destination_index')
  const query = input.query && typeof input.query === 'object' ? input.query : {}

  let result
  if (mode === 'property_search') {
    result = await client.searchProperties(query)
  } else if (mode === 'live_rates') {
    result = await client.getLiveRates(query)
  } else if (mode === 'destination_index') {
    const { areaSlug, ...rest } = query
    result = await client.getDestinationIndex(areaSlug || 'antalya-belek', rest)
  } else {
    throw new Error(`Unsupported mode: ${mode}`)
  }

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
}

main().catch(err => {
  process.stderr.write(`ERROR: ${err?.message || err}\n`)
  process.exit(1)
})
