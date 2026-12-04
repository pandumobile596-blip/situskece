"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import type { ActionState } from "@/lib/types";

/*
 * Every admin action is checked twice: requireAdmin() here, and
 * _assert_admin() inside each SECURITY DEFINER function in the database.
 */

const UUID_RE = /^[0-9a-f-]{36}$/i;

function id(formData: FormData, key = "id") {
  const v = String(formData.get(key) ?? "");
  if (!UUID_RE.test(v)) throw new Error("Invalid id");
  return v;
}

export async function markWithdrawalPaid(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_mark_withdrawal_paid", {
    p_withdrawal_id: id(formData),
    p_note: String(formData.get("note") ?? "").slice(0, 500) || null,
  });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin");
  return { ok: true, message: "Marked as paid." };
}

export async function rejectWithdrawal(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const reason = String(formData.get("note") ?? "").trim().slice(0, 500);
  if (!reason) return { ok: false, message: "Add a reason — the user will see it." };
  const { error } = await supabase.rpc("admin_reject_withdrawal", { p_withdrawal_id: id(formData), p_reason: reason });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin");
  return { ok: true, message: "Rejected and refunded." };
}

export async function releaseMatured(): Promise<void> {
  const { supabase } = await requireAdmin();
  await supabase.rpc("admin_release_matured");
  revalidatePath("/admin", "layout");
}

export async function releaseTransaction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  await supabase.rpc("admin_release_transaction", { p_tx_id: id(formData) });
  revalidatePath("/admin", "layout");
}

export async function reverseTransaction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  await supabase.rpc("admin_reverse_transaction", { p_tx_id: id(formData), p_reason: "admin_reversal" });
  revalidatePath("/admin", "layout");
}

export async function setUserFlag(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  await supabase.rpc("admin_set_user_flag", {
    p_user_id: id(formData),
    p_flagged: formData.get("flagged") === "true",
    p_reason: String(formData.get("reason") ?? "").slice(0, 300) || null,
  });
  revalidatePath("/admin", "layout");
}
