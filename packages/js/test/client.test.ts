import { test } from "node:test";
import assert from "node:assert/strict";
import { Chatdash, ChatdashError, VERSION } from "../src/index.ts";

/** A fake fetch that records the last request and returns a canned response. */
function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: any }[] = [];
  const fn = async (url: any, init: any) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  };
  return { fn: fn as unknown as typeof fetch, calls };
}

test("requires an api key", () => {
  assert.throws(() => new Chatdash({ apiKey: "" }), /API key is required/);
});

test("send posts to /v1/send with the key + client header and returns the result", async () => {
  const f = fakeFetch(200, { channel: "whatsapp", provider: "meta", requests: [{ sourceBlock: "text" }], preview: "hi", warnings: [], traceId: "t1" });
  const cd = new Chatdash({ apiKey: "cd_test_x", baseUrl: "https://api.example", fetch: f.fn });
  const res = await cd.send({ to: "15551234567", message: { blocks: [{ type: "text", text: "hi" }] } });
  assert.equal(res.traceId, "t1");
  const call = f.calls[0]!;
  assert.equal(call.url, "https://api.example/v1/send");
  assert.equal(call.init.method, "POST");
  assert.equal(call.init.headers["x-api-key"], "cd_test_x");
  assert.equal(call.init.headers["x-chatdash-client"], `sdk-ts/${VERSION}`);
  const sent = JSON.parse(call.init.body);
  assert.equal(sent.channel, "whatsapp"); // default applied
  assert.equal(sent.provider, "meta");
});

test("parse targets the provider query param", async () => {
  const f = fakeFetch(200, { kind: "message" });
  const cd = new Chatdash({ apiKey: "cd_test_x", baseUrl: "https://api.example", fetch: f.fn });
  await cd.parse({ any: "body" }, { provider: "slack" });
  assert.equal(f.calls[0]!.url, "https://api.example/v1/parse?provider=slack");
});

test("non-2xx throws ChatdashError with status + code", async () => {
  const f = fakeFetch(429, { error: "monthly_rich_render_limit", message: "limit reached" });
  const cd = new Chatdash({ apiKey: "cd_test_x", baseUrl: "https://api.example", fetch: f.fn });
  await assert.rejects(
    () => cd.send({ to: "1", message: {} }),
    (e: unknown) => e instanceof ChatdashError && e.status === 429 && e.code === "monthly_rich_render_limit",
  );
});
