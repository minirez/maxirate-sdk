# MaxiRate Apify Actor Proxy Template

Thin API proxy Actor that delegates all rate, parity, and destination benchmark queries to the **MaxiRate Hospitality Data API v1.1** (`https://api.maxirez.com/api/v1/maxirate/*`).

Zero browser runtime required.

## Run Locally

```bash
echo '{"mode":"destination_index","query":{"areaSlug":"antalya-belek","nights":7}}' \
  | MAXIRATE_API_KEY=mr_live_your_key_here node src/main.mjs
```
