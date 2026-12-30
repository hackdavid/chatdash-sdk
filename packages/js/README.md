# chatdash

Official Node / TypeScript SDK for [chatdash](https://chatdash.dev) — render an AI
agent's UI to any WhatsApp/Slack provider's payload and parse inbound webhooks,
all over one hosted API with one API key.

> **Status: preview — not on npm yet.** This client ships from this repo once stable. The MCP launcher [`chatdash-mcp-server`](../mcp) and the [remote MCP](https://chatdash.dev/mcp) are **live now**.

```bash
npm i chatdash   # coming soon
```

**Two methods are the whole API:** `send` (outbound: render → payloads) and `parse`
(inbound: webhook → event). `preview` and `capabilities` are optional helpers.

## Usage

```ts
import { Chatdash } from "chatdash";

const cd = new Chatdash();            // reads CHATDASH_API_KEY
// or: new Chatdash("cd_live_…")
// or: new Chatdash({ apiKey, baseUrl, timeoutMs })

const res = await cd.send({
  to: "15551234567",
  channel: "whatsapp",               // default
  provider: "meta",                  // default
  message: { blocks: [{ type: "text", text: "Hello 👋" }] },
});

res.requests;  // ready-to-send provider payloads (method/url/headers/body)
res.warnings;  // non-fatal degradations, if any
```

### Just the payloads

```ts
const { bodies } = await cd.send({ to, message, include: "body" });
// bodies[].body — send it with your own transport
```

### Parse an inbound webhook

```ts
const event = await cd.parse(webhookBody, { provider: "meta" });
// event.kind, event.ref, event.text, …
```

### Capabilities & health

```ts
await cd.capabilities();          // all channels
await cd.capabilities("slack");   // one channel's widgets + limits
await cd.health();                // { status, channels }
```

## Errors

Non-2xx responses throw `ChatdashError`:

```ts
import { ChatdashError } from "chatdash";
try {
  await cd.send({ to, message });
} catch (e) {
  if (e instanceof ChatdashError) {
    e.status;   // HTTP status (429 = quota, 422 = invalid message, …)
    e.code;     // e.g. "monthly_rich_render_limit"
    e.issues;   // validation issues for a 400
  }
}
```

## Config

| Option | Default | Env |
|---|---|---|
| `apiKey` | — (required) | `CHATDASH_API_KEY` |
| `baseUrl` | `https://chatdash.dev` | `CHATDASH_BASE_URL` |
| `timeoutMs` | `30000` | — |
| `fetch` | global `fetch` (Node 18+) | — |

Requires Node 18+ (global `fetch`). MIT licensed.
