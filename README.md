# chatdash SDKs & MCP

Official clients for [chatdash](https://chatdash.dev) — the universal messaging UI
layer for AI agents. Write an agent's UI once, render it to any WhatsApp provider's
payload, and parse any provider's webhook back to one normalized answer.

Everything here is a **thin client** over the hosted chatdash API. One API key
authenticates every surface; the rendering engine runs on chatdash's servers, so
these packages stay tiny and never go out of date.

| Package | Install | Language |
|---|---|---|
| [`chatdash`](packages/js) | `npm i chatdash` | Node / TypeScript |
| [`chatdash`](packages/python) | `pip install chatdash` | Python |
| Remote MCP | add `https://chatdash.dev/mcp` | any MCP client (recommended) |
| [`chatdash-mcp-server`](packages/mcp) | `npx -y chatdash-mcp-server` | MCP launcher (optional — stdio-only clients) |

## Get an API key

Sign in at [chatdash.dev](https://chatdash.dev) → **API keys** → create one
(`cd_live_…` or `cd_test_…`). The same key works for every package here. Keep it
secret; never commit it.

## Quick start

**Node / TypeScript**
```ts
import { Chatdash } from "chatdash";

const cd = new Chatdash(); // reads CHATDASH_API_KEY
const res = await cd.send({
  to: "15551234567",
  channel: "whatsapp",
  provider: "meta",
  message: { blocks: [{ type: "text", text: "Hello from chatdash 👋" }] },
});
console.log(res.requests); // ready-to-send provider payloads
```

**Python**
```python
from chatdash import Chatdash

cd = Chatdash()  # reads CHATDASH_API_KEY
res = cd.send(
    to="15551234567",
    channel="whatsapp",
    provider="meta",
    message={"blocks": [{"type": "text", "text": "Hello from chatdash 👋"}]},
)
print(res["requests"])
```

**MCP (remote)** — add chatdash to any MCP-capable agent:
```json
{
  "mcpServers": {
    "chatdash": {
      "url": "https://chatdash.dev/mcp",
      "headers": { "x-api-key": "cd_live_…" }
    }
  }
}
```
See [packages/mcp](packages/mcp) for clients that need a local launcher.

## What you can do

Two core methods — one per direction — are the whole product:

- **`send`** — *outbound*: render a message to a channel/provider's payload(s). (Pure render; it doesn't transmit — your transport or the provider delivers it.)
- **`parse`** — *inbound*: turn a provider webhook into one normalized event.

Two optional helpers you can ignore:

- **`preview`** — `send` with a lighter response (text preview + warnings only).
- **`capabilities`** — the widget vocabulary and per-channel limits (discovery).

The widget vocabulary (text, cards, tables, charts, forms, …) is documented at
[chatdash.dev/docs](https://chatdash.dev/docs) and returned live by `capabilities()`.

## Versioning

Independent [SemVer](https://semver.org) per package. New widgets/channels are
additive (minor bumps); the hosted `/v1` API is additive within a major. See the
[CHANGELOG](CHANGELOG.md).

## License

MIT — see [LICENSE](LICENSE).
