"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { spawn } = require("node:child_process");
const { parseBody, errorReply } = require("./index.js");

test("parseBody reads plain JSON and SSE", () => {
  assert.deepStrictEqual(parseBody("application/json", '{"jsonrpc":"2.0","id":1,"result":{}}'), [{ jsonrpc: "2.0", id: 1, result: {} }]);
  const sse = 'event: message\ndata: {"jsonrpc":"2.0","id":2,"result":{"a":1}}\n\n';
  assert.deepStrictEqual(parseBody("text/event-stream", sse), [{ jsonrpc: "2.0", id: 2, result: { a: 1 } }]);
});

test("errorReply is a JSON-RPC error", () => {
  assert.deepStrictEqual(errorReply(7, -32000, "x"), { jsonrpc: "2.0", id: 7, error: { code: -32000, message: "x" } });
});

// Live round trip against the hosted endpoint. Skipped when offline (SKIP_LIVE=1).
test("bridges initialize and tools/list to the hosted server", { skip: process.env.SKIP_LIVE === "1" }, async () => {
  const child = spawn(process.execPath, ["index.js"], { cwd: __dirname, stdio: ["pipe", "pipe", "inherit"] });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } } }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) + "\n");
  child.stdin.end();
  await new Promise((r) => child.on("close", r));
  const replies = out.trim().split("\n").map((l) => JSON.parse(l));
  assert.strictEqual(replies.length, 2);
  assert.strictEqual(replies[0].id, 1);
  assert.strictEqual(replies[0].result.serverInfo.name, "signalview");
  const names = replies[1].result.tools.map((t) => t.name).sort();
  assert.deepStrictEqual(names, ["get_call", "get_feed", "get_ledger", "get_signal", "get_track_record", "list_signals", "verify_call"]);
});
