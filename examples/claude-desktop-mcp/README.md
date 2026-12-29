# Claude Desktop & Cursor — MaxiRate MCP Setup (3 Minutes)

Connect Claude Desktop, Cursor, or any stdio MCP client to **200+ live European tour operator & OTA channels** with zero scraping infrastructure.

## 1. Get a Free Sandbox Key

Request a free `mr_live_` key (500 monthly queries, no credit card): https://maxirate.io/api/#sandbox

## 2. Add the Config

Copy `claude_desktop_config.json` into:
- **macOS (Claude Desktop):** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows (Claude Desktop):** `%APPDATA%\Claude\claude_desktop_config.json`
- **Cursor:** `.cursor/mcp.json`

Replace `mr_live_your_key_here` with your key and restart Claude Desktop / Cursor.

## Hosted Streamable-HTTP MCP (v2.0 — No Local Node Required)

For cloud agents and serverless runtimes, send JSON-RPC 2.0 `POST` requests directly to:

```text
POST https://api.maxirate.io/api/v2/maxirate/mcp
Authorization: Bearer mr_live_your_key_here
Content-Type: application/json
```

Exposes `decompose_package`, `create_rate_batch`, and `get_rate_history` (730-day ClickHouse Tier-A archive).

## 3. Five Sample European Prompts

1. **DACH parity check:** *"Find a 5-star resort in Belek and compare July 2027 7-night rates across Booking.com and German tour operators (POS `de`). Separate hotel-only vs package parity."*
2. **UK package spread:** *"Compare the same resort from UK POS (`uk`) for 2 adults, 7 nights, and flag any stop-sale channels."*
3. **Destination demand index:** *"List active MaxiRate destinations and fetch the ADR, stop-sale ratio, and parity spread for `antalya-belek`."*
4. **GIATA lookup:** *"Search the MaxiRate catalog for GIATA ID `16877` and return its external IDs and area slug."*
5. **Quota check:** *"Check my remaining MaxiRate monthly API quota."*
