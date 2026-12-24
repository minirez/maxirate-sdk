# n8n Daily Hotel & Package Parity Alert Workflow

Import `workflow.json` into n8n to monitor a hotel's parity spread every morning at 08:00 across **194 European tour operator & OTA channels** without maintaining any scrapers or proxies.

## Setup

1. In n8n, open **Workflows → Import from File** and select `workflow.json`.
2. Set two environment variables in your n8n instance:
   - `MAXIRATE_API_KEY`: your `mr_live_...` API key (free 500-call sandbox: https://maxirez.com/en/maxirate-api)
   - `ALERT_WEBHOOK_URL`: your Slack, Discord, Microsoft Teams, or custom webhook URL
3. Replace `propertyId` and `checkIn` in **Fetch MaxiRate Live Parity** with your target hotel (discover IDs via `GET /api/v1/maxirate/properties/search`).
4. Activate the workflow.
