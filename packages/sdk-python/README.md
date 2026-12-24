# maxirate (Python SDK)

Stdlib-only, zero-dependency Python 3.10+ client for the **MaxiRate Hospitality Data API v1.1** — normalized hotel rates, flight-inclusive tour operator packages, parity summaries, and destination ADR/stop-sale indices across **194 live channels in 27+ EU & CIS source markets**.

- Developer Portal & Free Sandbox (500 calls/mo, no CC): https://maxirez.com/en/maxirate-api
- German (DACH · 32 channels): https://maxirez.com/de/maxirate-api
- Interactive Docs (Scalar / OpenAPI 3.1): https://api.maxirez.com/api/v1/maxirate/docs

## Install

```bash
pip install maxirate
```

## Quickstart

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
    device_type="desktop",
)

print(rates["summary"]["hotel"], rates["summary"]["package"])
```

## License

MIT
