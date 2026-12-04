import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/admin";
import { POSTBACK_PROVIDERS, isIpAllowed, type ParsedPostback } from "@/lib/postback/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Outcome = { status: number; body: string; processed: boolean; message: string };

function clientIp(req: NextRequest) {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip");
}

async function collectParams(req: NextRequest) {
  const params: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => (params[k] = v));
  if (req.method === "POST") {
    const type = req.headers.get("content-type") ?? "";
    try {
      if (type.includes("application/json")) {
        const body = (await req.json()) as Record<string, unknown>;
        for (const [k, v] of Object.entries(body ?? {})) if (v !== null && v !== undefined) params[k] = String(v);
      } else if (type.includes("form")) {
        const form = await req.formData();
        form.forEach((v, k) => typeof v === "string" && (params[k] = v));
      }
    } catch {
      // Malformed body: fall through with query params only; verification will fail.
    }
  }
  return params;
}

async function handle(req: NextRequest, providerId: string): Promise<NextResponse> {
  const provider = POSTBACK_PROVIDERS[providerId];
  if (!provider) return new NextResponse("Unknown provider", { status: 404 });

  let supabase: ReturnType<typeof createServiceClient>;
  try {
    supabase = createServiceClient();
  } catch {
    return new NextResponse("Postbacks are not configured", { status: 503 });
  }

  const ip = clientIp(req);
  const params = await collectParams(req);

  let signatureValid = false;
  let externalTxId: string | null = null;
  let outcome: Outcome;

  try {
    if (!isIpAllowed(provider.id, ip)) {
      outcome = { status: 403, body: "Forbidden", processed: false, message: `IP ${ip ?? "unknown"} not allowlisted` };
    } else {
      const check = provider.verify({ params, requestUrl: req.nextUrl });
      signatureValid = check.valid;
      if (!check.valid) {
        outcome = { status: 403, body: "Invalid signature", processed: false, message: check.reason ?? "invalid signature" };
      } else {
        const parsed = provider.parse(params);
        if ("error" in parsed) {
          outcome = { status: 400, body: "Bad request", processed: false, message: parsed.error };
        } else {
          externalTxId = parsed.externalTxId;
          outcome = await apply(supabase, provider.id, parsed);
        }
      }
    }
  } catch (err) {
    outcome = { status: 500, body: "Error", processed: false, message: err instanceof Error ? err.message : "unexpected error" };
  }

  // Every attempt is logged, valid or not.
  const { hash: _h, sig: _s, ...loggable } = params;
  await supabase.from("postback_logs").insert({
    provider: provider.id,
    external_tx_id: externalTxId ?? params.trans_id ?? params.tx ?? params.tx_id ?? null,
    raw_payload: { ...loggable, _method: req.method, _has_signature: Boolean(_h || _s) },
    signature_valid: signatureValid,
    processed: outcome.processed,
    message: outcome.message.slice(0, 500),
    ip,
  });

  return new NextResponse(outcome.body, { status: outcome.status, headers: { "content-type": "text/plain" } });
}

async function apply(
  supabase: ReturnType<typeof createServiceClient>,
  provider: string,
  p: ParsedPostback,
): Promise<Outcome> {
  if (p.action === "credit" && !(p.points > 0)) {
    return { status: 400, body: "Bad request", processed: false, message: "credit with non-positive points" };
  }

  const { data, error } = await supabase.rpc("process_postback", {
    p_provider: provider,
    p_external_tx_id: p.externalTxId,
    p_user_id: p.userId,
    p_points: p.points || 0,
    p_payout_usd: p.payoutUsd,
    p_action: p.action,
    p_metadata: p.meta,
  });

  if (error) return { status: 500, body: "Error", processed: false, message: `rpc error: ${error.message}` };

  const result = data as { ok: boolean; code: string; bucket?: string; shortfall?: number };
  switch (result.code) {
    case "credited":
      return { status: 200, body: "OK", processed: true, message: `credited ${p.points} pts to ${result.bucket}` };
    case "reversed":
      return {
        status: 200,
        body: "OK",
        processed: true,
        message: `reversed${result.shortfall ? ` (shortfall ${result.shortfall} pts, user flagged)` : ""}`,
      };
    case "duplicate":
      // Acknowledge so the provider stops retrying, but nothing changed.
      return { status: 200, body: "OK", processed: false, message: "duplicate — already handled" };
    case "unknown_user":
    case "unknown_tx":
    case "invalid_points":
    case "invalid_action":
    case "missing_tx_id":
    case "not_reversible":
      return { status: 400, body: "Bad request", processed: false, message: result.code };
    default:
      return { status: 500, body: "Error", processed: false, message: `unexpected result ${JSON.stringify(result)}` };
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  return handle(req, (await ctx.params).provider);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  return handle(req, (await ctx.params).provider);
}
