"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatUsd } from "@/lib/utils";
import type { ActionState, Withdrawal } from "@/lib/types";

/**
 * Calls the request_withdrawal() RPC as the signed-in user. The database
 * checks the minimum, the balance and the email, locks the points and creates
 * the withdrawal in one transaction — the client can't skip any of it.
 */
export async function requestCashout(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("paypal_email") ?? "").trim();
  const points = Number.parseInt(String(formData.get("points") ?? ""), 10);
  if (!Number.isFinite(points) || points <= 0) return { ok: false, message: "Enter how many points to cash out." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("request_withdrawal", { p_points: points, p_paypal_email: email });
  if (error) return { ok: false, message: error.message };

  const w = data as Withdrawal;
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: `Done. ${formatUsd(w.amount_usd)} is on its way to ${w.paypal_email}. Expect it within 24 to 72 hours.`,
  };
}
