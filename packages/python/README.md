# chatdash

Official Python SDK for [chatdash](https://chatdash.dev) — render an AI agent's UI
to any WhatsApp/Slack provider's payload and parse inbound webhooks, all over one
hosted API with one API key.

> **Status: preview — not on PyPI yet.** This client ships from this repo once stable. The MCP launcher [`chatdash-mcp-server`](../mcp) and the [remote MCP](https://chatdash.dev/mcp) are **live now**.

```bash
pip install chatdash   # coming soon
```

**Two methods are the whole API:** `send` (outbound: render → payloads) and `parse`
(inbound: webhook → event). `preview` and `capabilities` are optional helpers.

## Usage

```python
from chatdash import Chatdash

cd = Chatdash()  # reads CHATDASH_API_KEY
# or: Chatdash("cd_live_…")
# or: Chatdash(api_key=..., base_url=..., timeout=30)

res = cd.send(
    to="15551234567",
    channel="whatsapp",   # default
    provider="meta",      # default
    message={"blocks": [{"type": "text", "text": "Hello 👋"}]},
)

res["requests"]  # ready-to-send provider payloads
res["warnings"]  # non-fatal degradations, if any
```

Use it as a context manager to close the HTTP connection pool:

```python
with Chatdash() as cd:
    cd.send(to="15551234567", message={"blocks": [{"type": "text", "text": "hi"}]})
```

### Just the payloads

```python
res = cd.send(to="15551234567", message=msg, include="body")
# res["bodies"][0]["body"] — send it with your own transport
```

### Parse an inbound webhook

```python
event = cd.parse(webhook_body, provider="meta")
# event["kind"], event["ref"], event["text"], …
```

### Capabilities & health

```python
cd.capabilities()         # all channels
cd.capabilities("slack")  # one channel's widgets + limits
cd.health()               # {"status": ..., "channels": [...]}
```

## Errors

Non-2xx responses raise `ChatdashError`:

```python
from chatdash import ChatdashError

try:
    cd.send(to="1", message=msg)
except ChatdashError as e:
    e.status   # HTTP status (429 = quota, 422 = invalid message, …)
    e.code     # e.g. "monthly_rich_render_limit"
    e.issues   # validation issues for a 400
```

## Config

| Arg | Default | Env |
|---|---|---|
| `api_key` | — (required) | `CHATDASH_API_KEY` |
| `base_url` | `https://chatdash.dev` | `CHATDASH_BASE_URL` |
| `timeout` | `30` (seconds) | — |

Requires Python 3.8+ and `httpx`. MIT licensed.
