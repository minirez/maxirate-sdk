/**
 * Thin zero-dependency stdio JSON-RPC 2.0 MCP Server for MaxiRate Data API v1.1.
 * Exposes 5 read/query tools mapped 1:1 to `/api/v1/maxirate/*`.
 */

export const MCP_PROTOCOL_VERSION = '2025-03-26'
export const MCP_SERVER_INFO = Object.freeze({
  name: '@maxirez/maxirate-mcp',
  version: '2.0.0'
})

export const MAXIRATE_MCP_TOOLS = Object.freeze([
  {
    name: 'maxirate_search_properties',
    description:
      'Search the shared MaxiRate hotel catalog by name, city, area, stars, or external IDs (giataId, expediaId, bookingSlug, googleEntityId).',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Property name query' },
        city: { type: 'string' },
        area: { type: 'string' },
        countryCode: { type: 'string', description: 'ISO-3166 alpha-2 code (e.g. TR)' },
        stars: { type: 'integer', minimum: 1, maximum: 5 },
        giataId: { type: 'string' },
        expediaId: { type: 'string' },
        bookingSlug: { type: 'string' },
        googleEntityId: { type: 'string' },
        page: { type: 'integer', minimum: 1, maximum: 100 },
        limit: { type: 'integer', minimum: 1, maximum: 50 }
      }
    }
  },
  {
    name: 'maxirate_live_rates',
    description:
      'Fetch cache-first and on-demand multi-channel hotel and package rates with separate parity summaries.',
    inputSchema: {
      type: 'object',
      required: ['propertyId', 'checkIn'],
      properties: {
        propertyId: { type: 'string', description: '24-hex catalog propertyId' },
        checkIn: { type: 'string', description: 'YYYY-MM-DD' },
        nights: { type: 'integer', minimum: 1, maximum: 14, default: 7 },
        adults: { type: 'integer', minimum: 1, maximum: 6, default: 2 },
        children: { type: 'array', items: { type: 'integer', minimum: 0, maximum: 17 } },
        productType: { type: 'string', enum: ['hotel', 'package'] },
        posCountry: { type: 'string', description: 'POS country (e.g. tr, de, uk)' },
        deviceType: { type: 'string', enum: ['desktop', 'mobile'] },
        departure: { type: 'string' },
        allowLive: { type: 'boolean', default: true }
      }
    }
  },
  {
    name: 'maxirate_list_destinations',
    description: 'List active destination rate index areas available on MaxiRate.',
    inputSchema: {
      type: 'object',
      properties: {
        city: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 200 }
      }
    }
  },
  {
    name: 'maxirate_destination_index',
    description:
      'Retrieve destination ADR, stop-sale ratio, median parity spread, and 7-day demand pressure series.',
    inputSchema: {
      type: 'object',
      required: ['areaSlug'],
      properties: {
        areaSlug: { type: 'string', description: 'Destination slug (e.g. antalya-belek)' },
        from: { type: 'string', description: 'YYYY-MM-DD' },
        to: { type: 'string', description: 'YYYY-MM-DD' },
        nights: { type: 'integer', minimum: 1, maximum: 14 }
      }
    }
  },
  {
    name: 'maxirate_quota',
    description: 'Check current monthly query quota usage and remaining balance for the API key.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'maxirate_create_batch',
    description:
      'Queue an asynchronous bulk rate batch (up to 5,000 property-date pairs) via Data API v2.',
    inputSchema: {
      type: 'object',
      required: ['items'],
      properties: {
        items: { type: 'array', description: 'Array of { propertyId/hotelId, checkIn, nights }' },
        format: { type: 'string', enum: ['ndjson', 'json', 'parquet_manifest'] },
        webhookUrl: { type: 'string' },
        includeTierB: { type: 'boolean', default: false }
      }
    }
  },
  {
    name: 'maxirate_rate_history',
    description:
      'Query up to 730 days of ClickHouse historical rates for a partner hotel (Tier-A default).',
    inputSchema: {
      type: 'object',
      required: ['hotelId'],
      properties: {
        hotelId: { type: 'string' },
        checkIn: { type: 'string' },
        days: { type: 'integer', minimum: 1, maximum: 730, default: 90 },
        includeTierB: { type: 'boolean', default: false }
      }
    }
  },
  {
    name: 'maxirate_decompose_package',
    description:
      'Decompose a flight-inclusive tour operator package into net hotel vs flight price.',
    inputSchema: {
      type: 'object',
      required: ['origin', 'destination', 'checkIn', 'packageTotal'],
      properties: {
        origin: { type: 'string' },
        destination: { type: 'string' },
        checkIn: { type: 'string' },
        nights: { type: 'integer', minimum: 1, maximum: 30, default: 7 },
        packageTotal: { type: 'number' },
        flightPerPerson: { type: 'number', default: 0 },
        adults: { type: 'integer', minimum: 1, maximum: 8, default: 2 }
      }
    }
  }
])

const jsonRpcOk = (id, result) => ({ jsonrpc: '2.0', id, result })
const jsonRpcErr = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } })

/**
 * Handles a single MCP JSON-RPC 2.0 request object against a `MaxiRateClient`.
 * Returns `null` for notifications (no `id`).
 */
export async function handleMcpMessage(msg, client) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return jsonRpcErr(msg?.id ?? null, -32600, 'Invalid JSON-RPC 2.0 request')
  }

  // Notifications carry no id and expect no reply
  if (!('id' in msg) || msg.id === undefined) {
    return null
  }

  const { id, method, params = {} } = msg

  if (method === 'initialize') {
    return jsonRpcOk(id, {
      protocolVersion: MCP_PROTOCOL_VERSION,
      serverInfo: MCP_SERVER_INFO,
      capabilities: {
        tools: { listChanged: false }
      }
    })
  }

  if (method === 'ping') {
    return jsonRpcOk(id, {})
  }

  if (method === 'tools/list') {
    return jsonRpcOk(id, { tools: MAXIRATE_MCP_TOOLS })
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name || '')
    const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {}
    const isKnownTool = MAXIRATE_MCP_TOOLS.some(t => t.name === toolName)
    if (!isKnownTool) {
      return jsonRpcErr(id, -32602, `Unknown tool: ${toolName}`)
    }
    if (!client) {
      return jsonRpcOk(id, {
        isError: true,
        content: [
          {
            type: 'text',
            text: 'MAXIRATE_API_KEY environment variable is required to call MaxiRate tools. Get a free Sandbox key at https://maxirate.io/api/.'
          }
        ]
      })
    }

    try {
      let data
      if (toolName === 'maxirate_search_properties') {
        data = await client.searchProperties(args)
      } else if (toolName === 'maxirate_live_rates') {
        data = await client.getLiveRates(args)
      } else if (toolName === 'maxirate_list_destinations') {
        data = await client.listDestinations(args)
      } else if (toolName === 'maxirate_destination_index') {
        const { areaSlug, ...query } = args
        data = await client.getDestinationIndex(areaSlug, query)
      } else if (toolName === 'maxirate_quota') {
        data = await client.getQuota()
      } else if (toolName === 'maxirate_create_batch') {
        data = await client.createBatch(args)
      } else if (toolName === 'maxirate_rate_history') {
        data = await client.getRateHistory(args)
      } else if (toolName === 'maxirate_decompose_package') {
        data = await client.decomposePackage(args)
      } else {
        return jsonRpcErr(id, -32602, `Unknown tool: ${toolName}`)
      }

      return jsonRpcOk(id, {
        content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        structuredContent: data
      })
    } catch (err) {
      return jsonRpcOk(id, {
        isError: true,
        content: [{ type: 'text', text: err?.message || 'Tool execution failed' }]
      })
    }
  }

  return jsonRpcErr(id, -32601, `Method not found: ${method}`)
}
