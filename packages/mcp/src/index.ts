/**
 * chatdash-mcp-server — a tiny, transparent stdio→remote bridge to the chatdash
 * MCP server (https://chatdash.dev/mcp).
 *
 * Most MCP clients (Claude, ChatGPT, Cursor, VS Code) can add the remote URL
 * directly and don't need this. It's for hosts that can only launch a local
 * command: it forwards every MCP message over HTTPS to chatdash's hosted server
 * and relays the replies. There is NO rendering engine and NO state here — the
 * heavy lifting (render widgets, parse replies) happens on chatdash's server,
 * metered to your API key.
 *
 * Trust: this process holds nothing. If you set CHATDASH_API_KEY it is sent, over
 * HTTPS, only to chatdash.dev as the `x-api-key` header — exactly as the HTTP API
 * docs describe. With no key it connects to the public, no-auth demo lane
 * (https://chatdash.dev/mcp/demo), so you can try it in seconds with nothing to sign up for.
 *
 * Env:
 *   CHATDASH_API_KEY   your cd_live_… / cd_test_… key (optional; omit for the demo)
 *   CHATDASH_MCP_URL   override the endpoint (default: /mcp with a key, /mcp/demo without)
 */
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { JSONRPCMessage } from "@modelcontextprotocol/sdk/types.js";

const VERSION = "0.1.1";
const log = (...a: unknown[]): void => console.error("[chatdash-mcp]", ...a);

const apiKey = (process.env.CHATDASH_API_KEY ?? "").trim();
const target = (process.env.CHATDASH_MCP_URL ?? "").trim() || (apiKey ? "https://chatdash.dev/mcp" : "https://chatdash.dev/mcp/demo");

let endpoint: URL;
try {
  endpoint = new URL(target);
} catch {
  log(`invalid CHATDASH_MCP_URL: ${target}`);
  process.exit(1);
}
// Never send an API key over plaintext. (localhost is allowed for self-hosting/dev.)
if (endpoint.protocol !== "https:" && endpoint.hostname !== "localhost" && endpoint.hostname !== "127.0.0.1") {
  log(`refusing to connect over insecure ${endpoint.protocol} — use https (your API key must not travel in the clear)`);
  process.exit(1);
}

const headers: Record<string, string> = { "x-chatdash-client": `mcp-launcher/${VERSION}` };
if (apiKey) headers["x-api-key"] = apiKey;

const remote = new StreamableHTTPClientTransport(endpoint, { requestInit: { headers } });
const local = new StdioServerTransport();

let closing = false;
let relayed = false; // have we seen any reply from the server yet?
function shutdown(code = 0): void {
  if (closing) return;
  closing = true;
  void Promise.allSettled([remote.close(), local.close()]).then(() => process.exit(code));
}

// Pipe both directions. Set handlers BEFORE start() so nothing is missed.
local.onmessage = (m: JSONRPCMessage) => {
  remote.send(m).catch((e: unknown) => {
    const msg = e instanceof Error ? e.message : String(e);
    log(`could not reach chatdash: ${msg}${/401|invalid|api.?key/i.test(msg) ? " — check CHATDASH_API_KEY" : ""}`);
    // If we fail before the handshake completes, surface it instead of hanging the host.
    if (!relayed) shutdown(1);
  });
};
remote.onmessage = (m: JSONRPCMessage) => {
  relayed = true;
  local.send(m).catch(() => {});
};
remote.onerror = (e: Error) => log("remote error:", e?.message ?? e);
local.onerror = (e: Error) => log("stdio error:", e?.message ?? e);
remote.onclose = () => shutdown(0);
local.onclose = () => shutdown(0);
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

await remote.start();
await local.start();
log(`v${VERSION} → ${endpoint.origin}${endpoint.pathname} ${apiKey ? "(authenticated)" : "(no key — public demo)"}`);
