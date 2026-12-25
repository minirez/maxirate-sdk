# @maxirez/maxirate-mcp

Thin stdio JSON-RPC 2.0 **Model Context Protocol (MCP)** server exposing the **MaxiRate Hospitality Data API v1.1** (**200+ live European tour operator & OTA channels across 27+ source markets**, **37,554 properties across 5 Mediterranean & EU markets**) directly to Claude Desktop, Cursor, and autonomous travel AI agents.

## Tools Exposed

| Tool | Description |
| --- | --- |
| `maxirate_search_properties` | Search the shared hotel catalog by name, city, area, stars, or external IDs (`giataId`, `expediaId`, `bookingSlug`, `googleEntityId`). |
| `maxirate_live_rates` | Fetch cache-first and on-demand multi-channel hotel & flight-package rates with separate parity summaries, `posCountry`, and `deviceType`. |
| `maxirate_list_destinations` | List active destination rate index areas. |
| `maxirate_destination_index` | Retrieve destination ADR, stop-sale ratio, parity spread, and forward demand series. |
| `maxirate_quota` | Check current monthly query quota usage and remaining balance. |

## Claude Desktop / Cursor Configuration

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

## Links

- Free Sandbox Key (500 calls/mo, no CC): https://maxirate.io/api/#sandbox
- German (DACH · 32 channels): https://maxirate.io/de/api/
- Interactive Docs (Scalar): https://api.maxirez.com/api/v1/maxirate/docs
- Source Code: https://github.com/minirez/maxirate-sdk

## License

MIT
