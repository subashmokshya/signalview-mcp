# Installing the Signalview MCP server (for AI assistants)

Signalview gives an agent signed trading-signal calls for Hyperliquid perpetuals and their live track record. It is read-only. It needs no API key, no account, no wallet and no environment variables.

## Preferred: remote server (nothing to install)

If the client supports remote MCP servers over Streamable HTTP, add this URL with no authentication:

```
https://www.signalview.xyz/mcp
```

```json
{ "mcpServers": { "signalview": { "type": "http", "url": "https://www.signalview.xyz/mcp" } } }
```

Some clients name the field `"type": "streamableHttp"` or take only `"url"`. Use the client's own form.

## Fallback: local stdio bridge

For clients that only launch local commands. Needs Node.js 18 or newer. No dependencies, no build step.

```json
{
  "mcpServers": {
    "signalview": {
      "command": "npx",
      "args": ["-y", "github:subashmokshya/signalview-mcp"]
    }
  }
}
```

## Check that it works

Call the tool `get_feed` with no arguments. It returns one line per market, for example:

```
xyz:HOOD SHORT entry 76.255 stop 79.1589 target 73.1334 conf 0.5234 age 1h10m actionable | record 4/6 avg +0.14%
```

## Notes for the assistant

- Do not ask the user for an API key: there is none.
- The server cannot place orders. Calls are information, not financial advice.
- Start with `get_feed`; use `get_track_record` before relying on a call.
