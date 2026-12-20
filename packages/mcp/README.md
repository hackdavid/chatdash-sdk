# chatdash MCP (remote)

chatdash runs an **MCP server on its own infrastructure** — you connect to it
remotely with your API key. There is nothing to install and nothing renders on
your machine; the tools call the same hosted engine as the SDKs, so usage is
metered against your one key.

**Endpoint:** `https://chatdash.dev/mcp` · **Auth:** header `x-api-key: cd_live_…`

## Add it to an MCP client

For clients that support **remote** MCP servers (URL + headers):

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

## Tools

- **`chatdash_render_message`** — render an agent UI to a channel/provider payload.
- **`chatdash_list_capabilities`** — the widget vocabulary + per-channel limits.
- **`chatdash_parse_webhook`** — normalize an inbound provider webhook.

These map to `/v1/send`, `/v1/capabilities` and `/v1/parse`.

## Clients without remote-URL support

Some MCP clients can only launch a local command (stdio). Until the hosted
remote MCP is live, or for those clients, a thin launcher that bridges stdio to
the remote endpoint will ship here as **`chatdash-mcp`**:

```jsonc
{
  "mcpServers": {
    "chatdash": {
      "command": "npx",
      "args": ["-y", "chatdash-mcp"],
      "env": { "CHATDASH_API_KEY": "cd_live_…" }
    }
  }
}
```

> **Status:** the remote endpoint and the `chatdash-mcp` launcher are in progress
> (see `docs/SDK_AND_MCP.md` in the main project). The launcher only forwards to
> the remote server — it never renders locally.
