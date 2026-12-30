# chatdash — SDKs & MCP

[![npm: chatdash-mcp-server](https://img.shields.io/npm/v/chatdash-mcp-server.svg?label=chatdash-mcp-server)](https://www.npmjs.com/package/chatdash-mcp-server)
[![MCP](https://img.shields.io/badge/MCP-compatible-5A5AFF.svg)](https://modelcontextprotocol.io)
[![license](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

**Give your AI agent a user interface.** [chatdash](https://chatdash.dev) is the UI layer for AI agents: your agent sends **one simple message**, and chatdash renders it as a real **dashboard, chart, table, menu, cart, receipt, buttons or form** — natively inside **ChatGPT, Claude, WhatsApp and Slack** — then turns the user's tap back into one clean answer.

This repo holds the **official open-source clients**. They're thin: the rendering engine runs on chatdash's servers, so these packages stay tiny, work the same everywhere, and never go out of date. One API key authenticates all of them, and **chatdash never holds your provider credentials.**

```
   your agent                     chatdash                        the user
  ┌──────────┐   one message    ┌──────────┐  native UI        ┌──────────┐
  │  "show   │ ───────────────► │  render  │ ───────────────►  │ 📊 taps  │
  │  revenue"│                  │  engine  │                   │  a button│
  └──────────┘ ◄─────────────── └──────────┘ ◄───────────────  └──────────┘
                one clean answer              parse the reply
```

---

## 🚀 Start in a minute — no code

You don't need to write anything to see it work.

- **Play with it** → open the **[builder](https://chatdash.dev/docs/build)**: compose a message, watch it render live in a ChatGPT/Claude-style window, and copy what you need. Nothing to install.
- **Add it to your AI assistant** → paste a connector into Claude or ChatGPT:
  - **Try free, no sign-up** — add this as a *no-auth* MCP connector, then ask *"show me the chatdash demo"*:
    ```
    https://chatdash.dev/mcp/demo
    ```
  - **For real** — [get a free API key](https://chatdash.dev/app/keys) and add:
    ```jsonc
    { "url": "https://chatdash.dev/mcp", "headers": { "x-api-key": "cd_live_…" } }
    ```

> On a host that can only launch a local command (e.g. Claude Desktop)? Use the one-line launcher below.

---

## 🧑‍💻 Use it in your app

| Surface | Install | Status |
|---|---|---|
| **Remote MCP** | add `https://chatdash.dev/mcp` (URL + `x-api-key`) | ✅ **live** |
| **MCP launcher** — [`chatdash-mcp-server`](packages/mcp) | `npx -y chatdash-mcp-server` | ✅ **live on npm** |
| **Node / TypeScript** — [`chatdash`](packages/js) | `npm i chatdash` | 🔜 coming soon |
| **Python** — [`chatdash`](packages/python) | `pip install chatdash` | 🔜 coming soon |

### MCP — the fastest path (live today)

Most agents and IDEs connect to the **remote URL** directly (see the no-code section above). For stdio-only hosts, the npm launcher bridges a local command to the same hosted server — no local engine, no credentials held:

```jsonc
{
  "mcpServers": {
    "chatdash": {
      "command": "npx",
      "args": ["-y", "chatdash-mcp-server"],
      "env": { "CHATDASH_API_KEY": "cd_live_…" }   // omit to use the free demo
    }
  }
}
```

Full guide + per-client config files → **[packages/mcp](packages/mcp)**.

### Node / TypeScript SDK  <sub>🔜 coming soon</sub>

```ts
import { Chatdash } from "chatdash";

const cd = new Chatdash();                 // reads CHATDASH_API_KEY
const res = await cd.send({
  to: "15551234567",
  channel: "whatsapp",                     // default
  provider: "meta",                        // default
  message: { blocks: [{ type: "kpi", items: [{ label: "Revenue", value: 48250, change: 12.4 }] }] },
});
res.requests;   // ready-to-send provider payloads — deliver with your own keys
```
API reference → **[packages/js](packages/js)**.

### Python SDK  <sub>🔜 coming soon</sub>

```python
from chatdash import Chatdash

cd = Chatdash()                            # reads CHATDASH_API_KEY
res = cd.send(
    to="15551234567",
    message={"blocks": [{"type": "kpi", "items": [{"label": "Revenue", "value": 48250, "change": 12.4}]}]},
)
res["requests"]                            # ready-to-send provider payloads
```
API reference → **[packages/python](packages/python)**.

---

## The whole product is two operations

Everything is **`send`** one way and **`parse`** the other:

```ts
// 1. Outbound: your agent's message → the provider's native payload(s)
const { requests } = await cd.send({ to, message });
//    deliver requests[] with your own WhatsApp/Slack credentials

// 2. Inbound: the user's tap/reply webhook → one normalized event
const event = await cd.parse(webhookBody, { provider: "meta" });
//    event.kind, event.ref, event.text — your agent continues the conversation
```

Two optional helpers you can ignore until you need them: **`preview`** (a lighter `send`) and **`capabilities`** (the live widget vocabulary + per-channel limits).

## What you can build

- A WhatsApp agent that replies with a **live KPI dashboard and a bar chart**, not a wall of text.
- A support bot that sends an **approve / reject** card and knows which one the manager tapped.
- A storefront assistant that shows a **menu, a cart and a receipt**, and takes the order.
- A booking flow that collects a **form** and confirms with an **event card** — all inside the chat.

Browse every widget, with live previews, at **[chatdash.dev/docs](https://chatdash.dev/docs)**.

## Why it's safe to adopt

- **One API key**, for every surface here. Keep it secret; never commit it.
- **The engine is hosted** — clients stay tiny and always current; a new widget or channel appears everywhere at once.
- **chatdash renders and parses; it never sends.** You get ready-to-send payloads and deliver them with **your own** provider credentials — chatdash never holds them. ([privacy notice](https://chatdash.dev/legal/privacy))
- **Open clients, additive API.** `/v1` is additive within a major version; see [CHANGELOG.md](CHANGELOG.md).

## Get an API key

Sign in at **[chatdash.dev](https://chatdash.dev)** → **API keys** → create one (`cd_live_…` or `cd_test_…`). The free tier is 50 rich renders/day, no card. The same key works for every package here.

## Packages

| Path | Package | What it is |
|---|---|---|
| [packages/mcp](packages/mcp) | `chatdash-mcp-server` (npm) | MCP launcher: stdio→remote bridge for local-command hosts. **Live.** |
| [packages/js](packages/js) | `chatdash` (npm) | Node / TypeScript thin client. _Coming soon._ |
| [packages/python](packages/python) | `chatdash` (PyPI) | Python thin client. _Coming soon._ |

## Versioning & contributing

Independent [SemVer](https://semver.org) per package; releases are tagged `js-vX.Y.Z` / `py-vX.Y.Z` / `mcp-vX.Y.Z`. New widgets and channels are additive. Issues and PRs welcome — please open an [issue](https://github.com/hackdavid/chatdash-sdk/issues) first for anything substantial.

## Support

- 📖 Docs — <https://chatdash.dev/docs>
- 🛠 Builder — <https://chatdash.dev/docs/build>
- 💬 Questions — <https://chatdash.dev/contact>

## License

[MIT](LICENSE) © chatdash
