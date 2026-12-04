#!/usr/bin/env node
/**
 * Fire a signed postback at the generic endpoint — handy for local testing.
 *
 *   npm run postback:test -- --user <profile uuid> --points 250
 *   npm run postback:test -- --user <uuid> --tx test-123 --action reversal
 *
 * Options: --user (required) --points (default 250) --tx (default random)
 *          --action credit|reversal (default credit) --usd (optional)
 *          --url (default http://localhost:3000)
 * Reads POSTBACK_SECRET from the environment or .env.local.
 */
import { createHmac, randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

function loadEnvLocal() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
}

loadEnvLocal();

const secret = process.env.POSTBACK_SECRET;
const user = arg("user");
const points = arg("points", "250");
const tx = arg("tx", `test-${randomUUID().slice(0, 8)}`);
const action = arg("action", "credit");
const usd = arg("usd", (Number(points) / 100 / 0.6).toFixed(4)); // pretend we keep ~40%
const base = arg("url", "http://localhost:3000");

if (!secret) {
  console.error("POSTBACK_SECRET is not set (env or .env.local).");
  process.exit(1);
}
if (!user) {
  console.error("Pass --user <profile uuid>. Find it in Supabase → Table editor → profiles.");
  process.exit(1);
}

const sig = createHmac("sha256", secret).update(`${tx}:${user}:${points}:${action}`).digest("hex");
const url = new URL("/api/postback/generic", base);
for (const [k, v] of Object.entries({ user_id: user, tx_id: tx, points, payout_usd: usd, action, sig })) {
  url.searchParams.set(k, v);
}

const res = await fetch(url);
console.log(`${action} ${points} pts  tx=${tx}`);
console.log(`→ HTTP ${res.status}: ${await res.text()}`);
console.log("Check the Admin → Ledger page for the postback log entry.");
