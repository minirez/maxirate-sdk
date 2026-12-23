# `@maxirez/maxirate-mcp`

Zero-dependency stdio MCP server exposing the **MaxiRate Hospitality Data API v1.1** to AI agents (Claude Desktop, Cursor, Antigravity, etc.).

## Configuration

```json
{
  "mcpServers": {
    "maxirate": {
      "command": "node",
      "args": ["/path/to/maxirate-sdk/packages/mcp-server/bin/maxirate-mcp.mjs"],
      "env": {
        "MAXIRATE_API_KEY": "mr_live_your_key_here"
      }
    }
  }
}
```

## Tools

- `maxirate_search_properties` — search shared catalog by name, city, area, stars, or external IDs
- `maxirate_live_rates` — cache-first + on-demand multi-channel rates with separate hotel vs package parity
- `maxirate_list_destinations` — list active destination rate index areas
- `maxirate_destination_index` — retrieve ADR, stop-sale ratio, parity spread, and 7-day demand pressure
- `maxirate_quota` — check monthly API query quota state
