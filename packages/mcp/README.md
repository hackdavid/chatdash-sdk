# chatdash-mcp-server

[![npm version](https://img.shields.io/npm/v/chatdash-mcp-server.svg)](https://www.npmjs.com/package/chatdash-mcp-server)
[![npm downloads](https://img.shields.io/npm/dm/chatdash-mcp-server.svg)](https://www.npmjs.com/package/chatdash-mcp-server)
[![license](https://img.shields.io/npm/l/chatdash-mcp-server.svg)](./LICENSE)
[![node](https://img.shields.io/node/v/chatdash-mcp-server.svg)](https://nodejs.org)

**Give any AI agent native messaging UI.** The [Model Context Protocol](https://modelcontextprotocol.io) server for [chatdash](https://chatdash.dev) — your agent sends one simple message and chatdash renders it as a real **dashboard, chart, table, menu, cart, receipt, buttons or form** inside ChatGPT, Claude, WhatsApp or Slack, and turns the user's tap back into one clean answer. One API key; the rendering engine runs on chatdash's servers.

## Two ways to connect

### 1. Remote URL (recommended)

Most modern MCP clients can add a remote server directly — **nothing to install**. Point them at the hosted endpoint:

```jsonc
{
  "mcpServers": {
    "chatdash": {
      "url": "https://chatdash.dev/mcp",
      "headers": { "x-api-key": "cd_live_your_key_here" }
    }
  }
}
```

ChatGPT connects via OAuth (paste the URL and sign in); Claude, Cursor and VS Code accept the URL + header above. No key yet? Add `https://chatdash.dev/mcp/demo` as a **no-auth** server and try it instantly.

### 2. This launcher (for stdio-only clients)

Some hosts (Claude Desktop, older Cursor) can only launch a **local command**. This package is a tiny, transparent **stdio → remote bridge**: it forwards MCP messages over HTTPS to the same hosted server and relays the replies. **No local engine, no state, no credentials held.**

With **no key** it connects to the public demo — try it in 10 seconds:

```jsonc
{
  "mcpServers": {
    "chatdash": {
      "command": "npx",
      "args": ["-y", "chatdash-mcp-server"]
    }
  }
}
```

With your key, for real use ([get one free](https://chatdash.dev/app/keys) — 50 rich renders/day, no card):

```jsonc
{
  "mcpServers": {
    "chatdash": {
      "command": "npx",
      "args": ["-y", "chatdash-mcp-server"],
      "env": { "CHATDASH_API_KEY": "cd_live_your_key_here" }
    }
  }
}
```

| Client | Config file |
|---|---|
| **Claude Desktop** | `claude_desktop_config.json` (Settings → Developer → Edit config) |
| **Cursor** | `~/.cursor/mcp.json` |
| **VS Code** (MCP) | `.vscode/mcp.json` |
| **Any MCP host** | its "command / args / env" (or "url / headers") server entry |

Restart the client after editing. The chatdash tools should appear.

## What your agent can do

Tools are generated from chatdash's widget registry, so they never drift:

- **`chatdash_render_message`** — render a message (KPIs, charts, tables, boards, menus, products, carts, receipts, order status, approvals, choices, forms, …) to a channel's native UI.
- **`chatdash_list_capabilities`** — the widgets a channel supports and their limits.
- **`chatdash_parse_webhook`** — turn an incoming provider webhook (a tap or reply) into one normalized event.

These map to `/v1/send`, `/v1/capabilities` and `/v1/parse`. The keyless demo exposes a zero-setup **`chatdash_demo`**.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `CHATDASH_API_KEY` | _(none)_ | Your `cd_live_…` / `cd_test_…` key. Omit for the public demo. |
| `CHATDASH_MCP_URL` | `https://chatdash.dev/mcp` (with a key) · `…/mcp/demo` (without) | Override the endpoint (e.g. self-hosting). Must be `https://` unless localhost. |

## How it works & why it's safe

```
your MCP client  ──stdio──►  chatdash-mcp-server  ──HTTPS + x-api-key──►  chatdash.dev/mcp
    (Claude, Cursor)           (this package)                               (render / parse)
```

- **No engine here.** Rendering and parsing happen on chatdash's server; this process only forwards bytes.
- **No credentials held.** `CHATDASH_API_KEY` is sent **only** to `chatdash.dev` over HTTPS, as the `x-api-key` header — exactly like the [HTTP API](https://chatdash.dev/docs/http-api). It is never written to disk or logged, and the bridge refuses to connect over plaintext.
- **chatdash never holds your provider credentials.** It returns ready-to-send payloads; your own backend delivers them with your own WhatsApp/Slack keys. See the [privacy notice](https://chatdash.dev/legal/privacy).
- **Open & minimal.** One small file, one dependency (the official MCP SDK). Source: [`packages/mcp`](https://github.com/hackdavid/chatdash-sdk/tree/main/packages/mcp).

## Links

- 🌐 Site — <https://chatdash.dev>
- 📖 MCP guide — <https://chatdash.dev/docs/mcp>
- 🛠 Builder (compose + preview + copy) — <https://chatdash.dev/docs/build>
- 🔑 Get an API key — <https://chatdash.dev/app/keys>

## License

[MIT](./LICENSE) © chatdash
