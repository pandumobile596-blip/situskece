import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import type { Withdrawal } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Pending cashouts as a CSV you can upload to PayPal Payouts (email, amount, currency, id, note). */
export async function GET() {
  const session = await getSession();
  if (!session || session.profile.role !== "admin") return new NextResponse("Not found", { status: 404 });

  const { data } = await session.supabase
    .from("withdrawals")
    .select("*")
    .eq("status", "pending")
    .order("created_at")
    .returns<Withdrawal[]>();

  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = (data ?? []).map((w) =>
    [w.paypal_email, Number(w.amount_usd).toFixed(2), "USD", w.id, "Your cashout - thanks for earning with us"]
      .map(esc)
      .join(","),
  );

  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return new NextResponse(lines.join("\n") + "\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="paypal-batch-${stamp}.csv"`,
      "cache-control": "no-store",
    },
  });
}
