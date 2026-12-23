# signalview-mcp

An [MCP](https://modelcontextprotocol.io/) server that gives AI agents **signed trading-signal calls for Hyperliquid perpetual futures**, with a live track record the agent can verify.

Read-only. No API key, no account, no wallet. It cannot place orders.

[![subashmokshya/signalview-mcp MCP server](https://glama.ai/mcp/servers/subashmokshya/signalview-mcp/badges/score.svg)](https://glama.ai/mcp/servers/subashmokshya/signalview-mcp)
[![Signalview Hyperliquid Signals MCP connector on Glama](https://glama.ai/mcp/connectors/xyz.signalview.www/signals/badges/score.svg)](https://glama.ai/mcp/connectors/xyz.signalview.www/signals)

## What an agent can do with it

| Tool | What it returns |
|---|---|
| `get_feed` | The whole market in a few hundred tokens: one line per market with the current action, entry, stop, target, whether it is still actionable, and that market's live record |
| `get_call` | The current signed call for one market and timeframe: long, short or flat, with entry reference, stop loss, take profit and whether it is still actionable |
| `get_ledger` | Past calls, newest first, each with its outcome (target hit, stopped out, superseded or expired) |
| `get_track_record` | Win rate and returns of resolved calls. Live results, not backtests |
| `get_scorecard` | The default model's whole live record by timeframe, before and after an assumed fee, losses included |
| `verify_call` | A check of one call's hash, ed25519 signature and its link to the previous ledger entry |
| `list_signals` | Published community signals with backtest metrics and live stats |
| `get_signal` | The definition, backtest metrics and live stats of one signal |

Markets are any perp listed on Hyperliquid (`BTC`, `ETH`, `SOL`, `HYPE`, stock perps such as `xyz:TSLA`). Timeframes are called styles: `flash` 15m, `scalp` 1h, `swing` 4h, `position` 1d, `macro` 3d.

Every call is signed and hash-chained when it is issued, so past calls cannot be edited or deleted afterwards. Returns in the track record are unlevered price moves before fees and funding.

## Install

Two ways to connect. Pick by what your client supports.

### 1. Remote (no install)

If your client accepts a remote MCP URL, point it at the hosted server:

```
https://www.signalview.xyz/mcp
```

```bash
# Claude Code
claude mcp add --transport http signalview https://www.signalview.xyz/mcp
```

```json
// Cursor: .cursor/mcp.json
{ "mcpServers": { "signalview": { "url": "https://www.signalview.xyz/mcp" } } }
```

### 2. Local stdio server (this repository)

For clients that only launch local servers, this package is a small stdio bridge to the hosted endpoint. It needs Node.js 18 or newer and has no dependencies.

```json
// Claude Desktop: claude_desktop_config.json
{
  "mcpServers": {
    "signalview": {
      "command": "npx",
      "args": ["-y", "github:subashmokshya/signalview-mcp"]
    }
  }
}
```

Or run it from a clone:

```bash
git clone https://github.com/subashmokshya/signalview-mcp
node signalview-mcp/index.js
```

### 3. Docker

```bash
docker build -t signalview-mcp https://github.com/subashmokshya/signalview-mcp.git
docker run -i --rm signalview-mcp
```

### 4. Agent skill (no MCP needed)

For agents that load skills instead of MCP servers, [`skills/signalview-signals`](skills/signalview-signals/SKILL.md) teaches the same thing over plain HTTP: how to read the feed and a call, check the record, verify a signature, and when not to act.

```bash
npx skills add subashmokshya/signalview-mcp
```

Or copy the `skills/signalview-signals` folder into your agent's skills directory.

AI assistants setting this server up for a user: see [`llms-install.md`](llms-install.md).

## How it works

`index.js` reads JSON-RPC messages from stdin, forwards each one to `https://www.signalview.xyz/mcp` over HTTPS, and writes the reply to stdout. That is all it does: it stores nothing, holds no credentials and sends nothing except the MCP messages your client produces.

| Environment variable | Default | Purpose |
|---|---|---|
| `SIGNALVIEW_MCP_URL` | `https://www.signalview.xyz/mcp` | Endpoint to forward to |
| `SIGNALVIEW_MCP_TIMEOUT_MS` | `30000` | Per-request timeout |

## Example prompts

- "What is Signalview's current call on ETH on the 4-hour timeframe?"
- "Show the live track record for the BTC 1-hour signal, then verify its latest call."
- "List the best-performing published signals for SOL."

## Test

```bash
npm test            # includes one live round trip to the hosted server
SKIP_LIVE=1 npm test
```

## Links

- Starter agent that follows these calls on a paper account (Python): https://github.com/subashmokshya/signalview-agent-starter
- Docs: <https://www.signalview.xyz/hyperliquid-mcp-server>
- REST, no key: `curl "https://www.signalview.xyz/v1/call?symbol=BTC&style=swing"` · reference: <https://www.signalview.xyz/agent-api.md> · OpenAPI: <https://www.signalview.xyz/openapi.json>
- Guides: [signals REST API](https://www.signalview.xyz/blog/hyperliquid-trading-signals-api) · [verify the track record yourself](https://www.signalview.xyz/blog/verify-trading-signal-track-record) · [pay per call with x402](https://www.signalview.xyz/blog/x402-trading-signals)
- Official MCP registry name: `xyz.signalview.www/signals`
- Signal engine (open source): <https://github.com/mokshyaprotocol/signalview>

## Disclaimer

Signals are information, not financial advice. Perpetual futures are leveraged and you can lose your entire margin. Past results do not predict future results.

## License

MIT
