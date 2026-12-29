# MaxiRate Hospitality Data API — Official Thin Clients, MCP Server & Examples

[![CI](https://github.com/minirez/maxirate-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/minirez/maxirate-sdk/actions/workflows/ci.yml)
[![npm SDK](https://img.shields.io/npm/v/@maxirez/maxirate-sdk?label=npm%20sdk)](https://www.npmjs.com/package/@maxirez/maxirate-sdk)
[![npm MCP](https://img.shields.io/npm/v/@maxirez/maxirate-mcp?label=npm%20mcp)](https://www.npmjs.com/package/@maxirez/maxirate-mcp)
[![PyPI](https://img.shields.io/pypi/v/maxirate?label=PyPI)](https://pypi.org/project/maxirate/)
[![OpenAPI 3.1](https://img.shields.io/badge/OpenAPI-3.1-0f766e)](https://api.maxirez.com/api/v1/maxirate/openapi.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Lightweight, zero-dependency open-source clients, **MCP server**, automation templates, and benchmark report generator for the **MaxiRate Hospitality Data API v1 & v2** — **200+ live European tour operator & OTA channels across 27+ source countries** normalized into one JSON schema.

```
Your App / RMS / Bedbank / AI Agent / n8n / Apify
   │
   ├── @maxirez/maxirate-sdk   (TypeScript / Node.js 18+)
   ├── maxirate                (Python 3.10+ · stdlib only)
   ├── @maxirez/maxirate-mcp   (MCP stdio server for Claude, Cursor, LangChain)
   └── generate-benchmark-report.mjs
   │
   ▼  HTTPS + Bearer mr_live_...
https://api.maxirez.com/api/v1/maxirate/*
```

> **Thin clients only:** All anti-bot infrastructure, proxy management, parsing, and rate normalization run server-side on MaxiRate. Zero guest PII — GDPR-compliant public retail pricing data only.

## European & Global Coverage (200+ Live Channels)

| Region | Channels | Highlights |
| --- | :---: | --- |
| **DACH (DE / AT / CH)** | **32** | TUI DE/AT/CH, DERTOUR DE/AT/CH, CHECK24, HolidayCheck, Alltours, Schauinsland, ANEX DE, Neckermann, Bentour, Restplatzbörse, TBE/Traffics, BILLA/REWE Reisen, Hotelplan, Kuoni, Migros, ltur |
| **CEE & Baltics** | **30** | TUI PL, Itaka, Rainbow, Wakacje, Čedok, Blue Style, Fischer, Exim, Kartago, Invia CZ/SK/HU, Travelplanet, Novaturas, Coral/Anex/Tez Baltics |
| **CIS** | **23** | Anex, Coral, Sunmar, Fun&Sun, Pegas, Tez Tour, Intourist, BG Operator, SAMO operators |
| **Nordics** | **21** | TUI Nordic SE/NO/DK/FI, Apollo SE/NO/DK/FI, Nazar, NLTG (Ving/Spies/Tjäreborg), Sunweb SE/DK, Sistaminuten, Restplass, Rejsepriser |
| **Balkans & Moldova** | **21** | DERTOUR RO, TUI RO, Paralela 45, Karpaten, Christian Tour, Fibula, Kontiki, Big Blue, 1A Travel, Megalo, Emerald |
| **UK & Ireland** | **13** | TUI UK / Hotel Only / IE, Jet2, First Choice, easyJet Holidays, On the Beach, loveholidays UK/IE, TravelSupermarket |
| **Benelux & France** | **12** | TUI NL/BE, Corendon NL/BE, Sunweb NL/BE/FR, Prijsvrij, D-reizen, Zoover, Promovacances, FRAM |
| **Global B2C & TR OTAs** | **42** | Booking.com, Expedia (6), Agoda, Hotels.com, Google Hotels EU/TR, Trivago, HRS, Lastminute (4), Vio, ZenHotels/Ostrovok, Wego, Almosafer + Turkish OTAs |

*Table breakdown reflects the core 194-channel snapshot; the live API currently runs 200+ active channels (217 total across 27+ source markets).*

**Catalog scope:** **67,000 properties across 10 countries** live today (**Italy 15,014 · Spain 14,772 · Türkiye 14,510 · Greece 12,974 · Portugal 2,841 · Egypt 2,275 · Austria 2,002 · Croatia 1,958 · Georgia 444 · Cyprus 210**), mapped to GIATA/Booking/Expedia/Google/TripAdvisor IDs; custom EU destinations available on Enterprise.

## Quick Links

- Website & Hotel Suite: https://maxirate.io
- Data API, MCP & Free Sandbox (500 calls/mo, no CC): https://maxirate.io/api/
- German (DACH · 32 channels): https://maxirate.io/de/api/
- Live Destination Benchmarks: https://maxirate.io/benchmarks/
- Glama MCP Directory: https://glama.ai/mcp/servers/minirez/maxirate-sdk
- Interactive API Docs (Scalar): https://api.maxirez.com/api/v1/maxirate/docs
- OpenAPI 3.1 JSON: https://api.maxirez.com/api/v1/maxirate/openapi.json
- Postman Collection v2.1: https://api.maxirez.com/api/v1/maxirate/postman.json

## Packages & Examples

| Path | Description |
| --- | --- |
| `packages/sdk-ts` | `@maxirez/maxirate-sdk` — zero-dep ESM client + `.d.ts` types |
| `packages/sdk-python` | `maxirate` — stdlib-only Python 3.10+ client |
| `packages/mcp-server` | `@maxirez/maxirate-mcp` — stdio JSON-RPC 2.0 MCP server (8 tools: v1 + v2 batches, 730d history, package decomposition) |
| `examples/claude-desktop-mcp` | 3-minute Claude Desktop / Cursor MCP config + 5 European prompts |
| `examples/langchain-travel-agent` | Python LangChain `StructuredTool` wrappers for live AI travel quotes |
| `examples/n8n-parity-alert-workflow` | Importable n8n daily parity-spread & webhook alert workflow |
| `examples/apify-actor` | Thin Apify Actor proxy template |
| `scripts/generate-benchmark-report.mjs` | Monthly anonymized Destination Rate & Parity Benchmark generator |

## 3-Minute MCP Setup (Claude Desktop / Cursor)

[![MaxiRate Hospitality Data MCP](https://glama.ai/mcp/servers/minirez/maxirate-sdk/badges/card.svg)](https://glama.ai/mcp/servers/minirez/maxirate-sdk)

```json
{
  "mcpServers": {
    "maxirate": {
      "command": "npx",
      "args": ["-y", "@maxirez/maxirate-mcp"],
      "env": {
        "MAXIRATE_API_KEY": "mr_live_your_key_here"
      }
    }
  }
}
```

## Quickstart (Node.js)

```js
import { MaxiRateClient } from '@maxirez/maxirate-sdk'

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
print(rates["summary"]["hotel"], rates["summary"]["package"])
```

## Pricing

- **Sandbox:** €0 / mo — 500 queries/mo, no credit card required
- **Starter:** €199 / mo + VAT — 25,000 queries/mo
- **Growth:** €599 / mo + VAT — 100,000 queries/mo, priority queue, 90-day demand index, Email & Slack SLA
- **Enterprise:** Custom — 500,000+ queries/mo, custom EU destinations & dedicated engineering SLA

*EU B2B VAT reverse charge eligible (invoiced in EUR by AdviceAl Online Turizm A.Ş., Akdeniz University Teknokent).*

## Running Tests

```bash
npm install --ignore-scripts
npm test
npm run pack:check
python -m unittest discover -s packages/sdk-python/tests -v
```

## License

MIT
