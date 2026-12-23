# MaxiRate Hospitality Data API — Official Thin Clients & Tools

Lightweight, zero-dependency open-source clients, MCP server, Apify Actor template, and benchmark report generator for the **MaxiRate Hospitality Data API v1.1**.

```
Your App / RMS / AI Agent / Apify Actor
   │
   ├── @maxirez/maxirate-sdk   (TypeScript / Node.js 18+)
   ├── maxirate                (Python 3.10+)
   ├── @maxirez/maxirate-mcp   (MCP stdio server for Claude, Cursor, etc.)
   └── generate-benchmark-report.mjs
   │
   ▼  HTTPS + Bearer mr_live_...
https://api.maxirez.com/api/v1/maxirate/*
```

> **Note:** This repository contains **only** thin HTTP client wrappers against the public MaxiRate REST API. All rate aggregation, anti-bot infrastructure, and normalization run server-side on MaxiRate.

## Quick Links

- Developer Showcase & Free Sandbox Key: https://maxirez.com/en/maxirate-api
- Interactive API Docs (Scalar): https://api.maxirez.com/api/v1/maxirate/docs
- OpenAPI 3.1 Specification: https://api.maxirez.com/api/v1/maxirate/openapi.json
- Postman Collection v2.1: https://api.maxirez.com/api/v1/maxirate/postman.json

## Packages

| Path | Description |
| --- | --- |
| `packages/sdk-ts` | `@maxirez/maxirate-sdk` — zero-dep ESM client + `.d.ts` types |
| `packages/mcp-server` | `@maxirez/maxirate-mcp` — zero-dep stdio JSON-RPC 2.0 MCP server |
| `packages/sdk-python` | `maxirate` — stdlib-only Python 3.10+ client |
| `examples/apify-actor` | Thin Apify Actor proxy template |
| `scripts/generate-benchmark-report.mjs` | Monthly Destination Rate & Parity Benchmark generator (Markdown + JSON) |

## Quickstart (Node.js)

```js
import { MaxiRateClient } from './packages/sdk-ts/src/client.mjs'

const client = new MaxiRateClient({ apiKey: process.env.MAXIRATE_API_KEY })
const catalog = await client.searchProperties({ city: 'Antalya', stars: 5, limit: 5 })
const rates = await client.getLiveRates({
  propertyId: catalog.items[0].propertyId,
  checkIn: '2027-07-15',
  nights: 7,
  adults: 2,
  posCountry: 'de',
  deviceType: 'desktop'
})
console.log(rates.summary.hotel, rates.summary.package)
```

## Quickstart (Python)

```python
import os
from maxirate import MaxiRateClient

client = MaxiRateClient(api_key=os.environ["MAXIRATE_API_KEY"])
catalog = client.search_properties(city="Antalya", stars=5, limit=5)
rates = client.get_live_rates(
    property_id=catalog["items"][0]["propertyId"],
    check_in="2027-07-15",
    nights=7,
    adults=2,
    pos_country="de",
)
print(rates["summary"]["hotel"])
```

## Running Tests

```bash
node --test packages/sdk-ts/test/client.test.mjs packages/mcp-server/test/server.test.mjs scripts/benchmark-report.test.mjs
python -m unittest discover -s packages/sdk-python/tests -v
```

## License

MIT
