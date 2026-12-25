# @maxirez/maxirate-sdk

Zero-dependency TypeScript/JavaScript ESM client for the **MaxiRate Hospitality Data API v1.1** — normalized hotel rates, flight-inclusive tour operator packages, parity summaries, and destination ADR/stop-sale indices across **194 live channels in 27+ EU & CIS source markets**.

- Developer Portal & Free Sandbox (500 calls/mo, no CC): https://maxirez.com/en/maxirate-api
- German (DACH · 32 channels): https://maxirez.com/de/maxirate-api
- Interactive Docs (Scalar / OpenAPI 3.1): https://api.maxirez.com/api/v1/maxirate/docs

## Install

```bash
npm install @maxirez/maxirate-sdk
```

## Quickstart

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

## License

MIT
