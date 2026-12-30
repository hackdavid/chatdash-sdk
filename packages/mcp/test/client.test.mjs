/**
 * Drives the built bridge exactly as an MCP client (Claude Desktop/Cursor) would:
 * spawns `node dist/index.js`, speaks MCP over stdio, and asserts it reaches the
 * live public demo (https://chatdash.dev/mcp/demo) — initialize, tools/list, and a
 * real tool call that returns a rendered widget. Requires network. Run after `npm run build`.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const here = dirname(fileURLToPath(import.meta.url));
const entry = join(here, "..", "dist", "index.js");

let client;

before(async () => {
  const env = { ...process.env, CHATDASH_MCP_URL: "https://chatdash.dev/mcp/demo" };
  delete env.CHATDASH_API_KEY; // force the keyless demo path
  const transport = new StdioClientTransport({ command: process.execPath, args: [entry], env });
  client = new Client({ name: "chatdash-mcp-selftest", version: "0.0.0" }, { capabilities: {} });
  await client.connect(transport); // MCP initialize handshake through the bridge
});

after(async () => { await client?.close(); });

test("bridge forwards initialize + tools/list (reaches the live demo)", async () => {
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);
  assert.ok(names.includes("chatdash_demo"), `tools: ${names.join(", ")}`);
  assert.ok(names.includes("chatdash_list_capabilities"), `tools: ${names.join(", ")}`);
});

test("bridge forwards a tool call and relays the rendered result", async () => {
  const res = await client.callTool({ name: "chatdash_demo", arguments: {} });
  assert.equal(res.isError ?? false, false, "tool call should not error");
  const hasContent = Array.isArray(res.content) && res.content.length > 0;
  const hasStructured = res.structuredContent && typeof res.structuredContent === "object";
  assert.ok(hasContent || hasStructured, "result carries content or structuredContent (a rendered widget)");
});

test("capabilities tool returns the widget vocabulary", async () => {
  const res = await client.callTool({ name: "chatdash_list_capabilities", arguments: {} });
  assert.equal(res.isError ?? false, false);
  const text = (res.content ?? []).map((c) => c.text ?? "").join(" ");
  assert.match(text + JSON.stringify(res.structuredContent ?? {}), /kpi|chart|widget|capabilit/i);
});
