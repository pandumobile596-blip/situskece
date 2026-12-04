import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type PostbackAction = "credit" | "reversal";

export interface ParsedPostback {
  externalTxId: string;
  userId: string;
  points: number;
  payoutUsd: number | null;
  action: PostbackAction;
  meta: Record<string, unknown>;
}

export interface PostbackContext {
  params: Record<string, string>;
  /** The URL as received (for providers that sign the full URL). */
  requestUrl: URL;
}

export interface PostbackProvider {
  id: string;
  label: string;
  /** Env var(s) that must be set for verification to be possible. */
  secretEnv: string;
  verify(ctx: PostbackContext): { valid: boolean; reason?: string };
  parse(params: Record<string, string>): ParsedPostback | { error: string };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a.toLowerCase(), "utf8");
  const bb = Buffer.from(b.toLowerCase(), "utf8");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

function toPoints(raw: string | undefined) {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(Math.abs(n)) : NaN;
}

function toUsd(raw: string | undefined) {
  if (raw === undefined || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.abs(n) : null;
}

function baseChecks(txId: string | undefined, userId: string | undefined) {
  if (!txId) return "missing transaction id";
  if (txId.length > 128) return "transaction id too long";
  if (!userId || !UUID_RE.test(userId)) return "missing or malformed user id";
  return null;
}

/**
 * CPX Research
 * Postback URL to set in the CPX dashboard:
 *   https://YOUR_DOMAIN/api/postback/cpx?status={status}&trans_id={trans_id}&user_id={user_id}
 *     &amount_local={amount_local}&amount_usd={amount_usd}&hash={secure_hash}
 * hash = md5("{trans_id}-{CPX_SECURE_HASH}")
 * status 1 = completed, 2 = reversed/canceled.
 * Set your CPX currency to points (e.g. 100 per USD) so amount_local is in points.
 */
const cpx: PostbackProvider = {
  id: "cpx",
  label: "CPX Research",
  secretEnv: "CPX_SECURE_HASH",
  verify({ params }) {
    const secret = process.env.CPX_SECURE_HASH;
    if (!secret) return { valid: false, reason: "CPX_SECURE_HASH not configured" };
    if (!params.hash || !params.trans_id) return { valid: false, reason: "missing hash" };
    const expected = createHash("md5").update(`${params.trans_id}-${secret}`).digest("hex");
    return safeEqualHex(expected, params.hash) ? { valid: true } : { valid: false, reason: "hash mismatch" };
  },
  parse(p) {
    const err = baseChecks(p.trans_id, p.user_id);
    if (err) return { error: err };
    const action: PostbackAction | null = p.status === "1" ? "credit" : p.status === "2" ? "reversal" : null;
    if (!action) return { error: `unsupported status "${p.status}"` };
    return {
      externalTxId: p.trans_id,
      userId: p.user_id,
      points: toPoints(p.amount_local),
      payoutUsd: toUsd(p.amount_usd),
      action,
      meta: { status: p.status, offer_id: p.offer_id ?? null, ip_click: p.ip_click ?? null },
    };
  },
};

/**
 * BitLabs
 * Callback URL to set in the BitLabs dashboard (BitLabs appends &hash=…):
 *   https://YOUR_DOMAIN/api/postback/bitlabs?uid=[%UID%]&tx=[%TX%]&val=[%VAL%]&usd=[%RAW%]&type=[%TYPE%]
 * hash = HMAC-SHA1(full URL without "&hash=…", BITLABS_SECRET), hex.
 * type RECONCILIATION = reversal; everything else with val > 0 = credit.
 * Confirm placeholder names against your BitLabs dashboard before going live.
 */
const bitlabs: PostbackProvider = {
  id: "bitlabs",
  label: "BitLabs",
  secretEnv: "BITLABS_SECRET",
  verify({ params, requestUrl }) {
    const secret = process.env.BITLABS_SECRET;
    if (!secret) return { valid: false, reason: "BITLABS_SECRET not configured" };
    if (!params.hash) return { valid: false, reason: "missing hash" };

    const strip = (u: string) => u.replace(/[?&]hash=[^&]*$/, "");
    const candidates = new Set<string>([strip(requestUrl.toString())]);
    // Behind a proxy/CDN the incoming URL can differ from the public one BitLabs signed.
    const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
    if (site) candidates.add(strip(`${site}${requestUrl.pathname}${requestUrl.search}`));

    for (const url of candidates) {
      const expected = createHmac("sha1", secret).update(url).digest("hex");
      if (safeEqualHex(expected, params.hash)) return { valid: true };
    }
    return { valid: false, reason: "hash mismatch" };
  },
  parse(p) {
    const err = baseChecks(p.tx, p.uid);
    if (err) return { error: err };
    const type = (p.type ?? "").toUpperCase();
    const action: PostbackAction = type === "RECONCILIATION" ? "reversal" : "credit";
    const points = toPoints(p.val);
    if (action === "credit" && !(points > 0)) return { error: `no reward for type "${type || "unknown"}"` };
    return {
      externalTxId: p.tx,
      userId: p.uid,
      points,
      payoutUsd: toUsd(p.usd),
      action,
      meta: { type },
    };
  },
};

/**
 * Generic HMAC endpoint — for local testing or any network that lets you
 * build your own signature.
 *   GET/POST /api/postback/generic?user_id=&tx_id=&points=&payout_usd=&action=credit|reversal&sig=
 * sig = hex HMAC-SHA256("{tx_id}:{user_id}:{points}:{action}", POSTBACK_SECRET)
 */
const generic: PostbackProvider = {
  id: "generic",
  label: "Generic S2S",
  secretEnv: "POSTBACK_SECRET",
  verify({ params }) {
    const secret = process.env.POSTBACK_SECRET;
    if (!secret) return { valid: false, reason: "POSTBACK_SECRET not configured" };
    if (!params.sig) return { valid: false, reason: "missing sig" };
    const action = params.action || "credit";
    const expected = signGenericPostback(secret, params.tx_id ?? "", params.user_id ?? "", params.points ?? "", action);
    return safeEqualHex(expected, params.sig) ? { valid: true } : { valid: false, reason: "signature mismatch" };
  },
  parse(p) {
    const err = baseChecks(p.tx_id, p.user_id);
    if (err) return { error: err };
    const action = (p.action || "credit") as PostbackAction;
    if (action !== "credit" && action !== "reversal") return { error: `unsupported action "${p.action}"` };
    return {
      externalTxId: p.tx_id,
      userId: p.user_id,
      points: toPoints(p.points),
      payoutUsd: toUsd(p.payout_usd),
      action,
      meta: { offer: p.offer ?? null },
    };
  },
};

export function signGenericPostback(secret: string, txId: string, userId: string, points: string, action: string) {
  return createHmac("sha256", secret).update(`${txId}:${userId}:${points}:${action}`).digest("hex");
}

export const POSTBACK_PROVIDERS: Record<string, PostbackProvider> = { cpx, bitlabs, generic };

/** Optional IP allowlist: POSTBACK_ALLOWED_IPS_CPX="1.2.3.4,5.6.7.8" */
export function isIpAllowed(providerId: string, ip: string | null) {
  const raw = process.env[`POSTBACK_ALLOWED_IPS_${providerId.toUpperCase()}`];
  if (!raw?.trim()) return true;
  const allowed = raw.split(",").map((s) => s.trim()).filter(Boolean);
  return ip !== null && allowed.includes(ip);
}
