import Link from "next/link";
import { AlertTriangle, Download } from "lucide-react";
import { WithdrawalActions } from "@/components/admin/withdrawal-actions";
import { WithdrawalStatusBadge } from "@/components/app/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatPoints, formatUsd, timeAgo } from "@/lib/utils";
import type { Profile, Withdrawal } from "@/lib/types";

export const dynamic = "force-dynamic";

type RiskRow = Pick<Profile, "id" | "email" | "created_at" | "is_flagged" | "flag_reason" | "utm_source" | "referred_by">;

export default async function AdminQueuePage() {
  const { supabase } = await requireAdmin();

  const [{ data: pending }, { data: processed }] = await Promise.all([
    supabase.from("withdrawals").select("*").eq("status", "pending").order("created_at").returns<Withdrawal[]>(),
    supabase
      .from("withdrawals")
      .select("*")
      .neq("status", "pending")
      .order("processed_at", { ascending: false })
      .limit(20)
      .returns<Withdrawal[]>(),
  ]);

  const queue = pending ?? [];
  const userIds = [...new Set(queue.map((w) => w.user_id))];
  const emails = [...new Set(queue.map((w) => w.paypal_email))];

  // Risk signals for everyone in the queue.
  const [{ data: profiles }, { data: reversals }, { data: earned }, { data: sharedPaypal }] = userIds.length
    ? await Promise.all([
        supabase
          .from("profiles")
          .select("id, email, created_at, is_flagged, flag_reason, utm_source, referred_by")
          .in("id", userIds)
          .returns<RiskRow[]>(),
        supabase.from("point_transactions").select("user_id").eq("type", "reversal").in("user_id", userIds),
        supabase
          .from("point_transactions")
          .select("user_id, points")
          .in("type", ["earn_pending", "earn_available"])
          .neq("status", "reversed")
          .in("user_id", userIds),
        supabase.from("withdrawals").select("user_id, paypal_email").in("paypal_email", emails),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const reversalCount = new Map<string, number>();
  for (const r of reversals ?? []) reversalCount.set(r.user_id, (reversalCount.get(r.user_id) ?? 0) + 1);
  const earnedBy = new Map<string, number>();
  for (const r of earned ?? []) earnedBy.set(r.user_id, (earnedBy.get(r.user_id) ?? 0) + Number(r.points));
  const accountsPerPaypal = new Map<string, Set<string>>();
  for (const r of sharedPaypal ?? []) {
    if (!accountsPerPaypal.has(r.paypal_email)) accountsPerPaypal.set(r.paypal_email, new Set());
    accountsPerPaypal.get(r.paypal_email)!.add(r.user_id);
  }

  const totalUsd = queue.reduce((s, w) => s + Number(w.amount_usd), 0);

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Requests waiting</p>
          <p className="num mt-1 text-2xl font-semibold">{queue.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Batch total</p>
          <p className="num mt-1 text-2xl font-semibold text-money-strong">{formatUsd(totalUsd)}</p>
        </Card>
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm text-muted-foreground">Oldest request</p>
            <p className="mt-1 text-2xl font-semibold">{queue[0] ? timeAgo(queue[0].created_at) : "—"}</p>
          </div>
          {queue.length > 0 && (
            <Button asChild variant="outline" size="sm">
              <a href="/admin/export" download>
                <Download aria-hidden /> PayPal CSV
              </a>
            </Button>
          )}
        </Card>
      </div>

      <section>
        <h2 className="text-lg font-semibold tracking-tight">Pending cashouts</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Send the PayPal payout first (e.g. a Payouts batch from the CSV), then mark each request as paid. Rejecting
          refunds the points to the user&apos;s Available balance.
        </p>
        <Card className="mt-3 overflow-hidden">
          {queue.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">Queue is clear.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Requested</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>PayPal</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {queue.map((w) => {
                  const p = profileById.get(w.user_id);
                  const ageDays = p ? Math.floor((Date.now() - new Date(p.created_at).getTime()) / 86_400_000) : null;
                  const revs = reversalCount.get(w.user_id) ?? 0;
                  const shared = (accountsPerPaypal.get(w.paypal_email)?.size ?? 1) > 1;
                  const risky = p?.is_flagged || revs > 0 || shared || (ageDays !== null && ageDays < 2);
                  return (
                    <TableRow key={w.id}>
                      <TableCell className="whitespace-nowrap text-slate-600">
                        {formatDateTime(w.created_at)}
                        <div className="text-xs text-muted-foreground">{timeAgo(w.created_at)}</div>
                      </TableCell>
                      <TableCell>
                        <Link href={`/admin/users?q=${encodeURIComponent(p?.email ?? "")}`} className="font-medium hover:underline">
                          {p?.email ?? w.user_id.slice(0, 8)}
                        </Link>
                        <div className="num text-xs text-muted-foreground">
                          {ageDays !== null && `Joined ${ageDays}d ago`}
                          {p?.utm_source && ` · ${p.utm_source}`}
                          {p?.referred_by && " · referred"}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[200px] break-all font-mono text-xs">{w.paypal_email}</TableCell>
                      <TableCell className="num whitespace-nowrap text-right">
                        <div className="font-semibold">{formatUsd(w.amount_usd)}</div>
                        <div className="text-xs text-muted-foreground">{formatPoints(w.points)} pts</div>
                      </TableCell>
                      <TableCell className="min-w-[170px]">
                        <div className="flex flex-wrap gap-1">
                          {!risky && <Badge variant="money">No signals</Badge>}
                          {p?.is_flagged && (
                            <Badge variant="danger" title={p.flag_reason ?? undefined}>
                              <AlertTriangle aria-hidden /> Flagged
                            </Badge>
                          )}
                          {revs > 0 && <Badge variant="pending">{revs} reversal{revs > 1 ? "s" : ""}</Badge>}
                          {shared && <Badge variant="danger">PayPal shared</Badge>}
                          {ageDays !== null && ageDays < 2 && <Badge variant="pending">New account</Badge>}
                        </div>
                        <p className="num mt-1 text-xs text-muted-foreground">
                          Lifetime earned {formatPoints(earnedBy.get(w.user_id) ?? 0)} pts
                        </p>
                      </TableCell>
                      <TableCell>
                        <WithdrawalActions id={w.id} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section>
        <h2 className="text-lg font-semibold tracking-tight">Recently processed</h2>
        <Card className="mt-3 overflow-hidden">
          {(processed ?? []).length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">Nothing processed yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Processed</TableHead>
                  <TableHead>PayPal</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(processed ?? []).map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="whitespace-nowrap text-slate-600">
                      {w.processed_at ? formatDateTime(w.processed_at) : "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{w.paypal_email}</TableCell>
                    <TableCell className="num text-right font-medium">{formatUsd(w.amount_usd)}</TableCell>
                    <TableCell>
                      <WithdrawalStatusBadge status={w.status} />
                    </TableCell>
                    <TableCell className="max-w-[260px] text-xs text-slate-600">{w.admin_note ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>
    </div>
  );
}
