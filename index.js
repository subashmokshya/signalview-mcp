#!/usr/bin/env node
// signalview-mcp — a local stdio MCP server for Signalview's Hyperliquid signals.
//
// It is a thin bridge: every JSON-RPC message an MCP client writes to stdin is
// forwarded to Signalview's hosted, read-only endpoint, and the reply is written
// to stdout. No dependencies, no API key, no account. Nothing here can place an
// order or touch a wallet; the seven tools only read.
//
// Use this when your MCP client only speaks stdio. Clients that accept a remote
// URL can connect to https://www.signalview.xyz/mcp directly and skip this.
"use strict";

const readline = require("node:readline");

const ENDPOINT = process.env.SIGNALVIEW_MCP_URL || "https://www.signalview.xyz/mcp";
const TIMEOUT_MS = Number(process.env.SIGNALVIEW_MCP_TIMEOUT_MS || 30000);

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function errorReply(id, code, message) {
  return { jsonrpc: "2.0", id: id === undefined ? null : id, error: { code, message } };
}

// A reply body is plain JSON today; accept an SSE stream too so the bridge keeps
// working if the endpoint starts streaming.
function parseBody(contentType, text) {
  if ((contentType || "").includes("text/event-stream")) {
    return text
      .split(/\r?\n\r?\n/)
      .map((ev) => ev.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n"))
      .filter(Boolean)
      .map((d) => JSON.parse(d));
  }
  const parsed = JSON.parse(text);
  return Array.isArray(parsed) ? parsed : [parsed];
}

async function forward(message) {
  const isRequest = message && typeof message === "object" && !Array.isArray(message) && "id" in message && "method" in message;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "User-Agent": "signalview-mcp/0.1.0",
      },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await res.text();
    if (!text.trim()) return; // 202 for a notification: nothing to relay
    if (!res.ok && isRequest) {
      send(errorReply(message.id, -32000, `Signalview endpoint returned HTTP ${res.status}`));
      return;
    }
    for (const reply of parseBody(res.headers.get("content-type"), text)) send(reply);
  } catch (err) {
    if (isRequest) send(errorReply(message.id, -32000, `Could not reach Signalview: ${err && err.message ? err.message : err}`));
    else process.stderr.write(`[signalview-mcp] ${err && err.message ? err.message : err}\n`);
  }
}

function main() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let pending = Promise.resolve();
  rl.on("line", (line) => {
    const raw = line.trim();
    if (!raw) return;
    let message;
    try {
      message = JSON.parse(raw);
    } catch {
      send(errorReply(null, -32700, "Parse error"));
      return;
    }
    // Keep replies in the order the requests arrived.
    pending = pending.then(() => forward(message));
  });
  rl.on("close", () => pending.finally(() => process.exit(0)));
}

if (require.main === module) main();

module.exports = { parseBody, errorReply, ENDPOINT };
