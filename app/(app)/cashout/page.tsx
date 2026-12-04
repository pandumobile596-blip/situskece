import type { Metadata } from "next";
import { Clock3, Info } from "lucide-react";
import { CashoutForm } from "@/components/app/cashout-form";
import { PageHeader } from "@/components/app/page-header";
import { WithdrawalStatusBadge } from "@/components/app/status-badges";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAppSettings, requireSession } from "@/lib/auth";
import { formatDateTime, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";
import type { Withdrawal } from "@/lib/types";

export const metadata: Metadata = { title: "Cashout" };

export default async function CashoutPage() {
  const [{ profile, supabase, user }, settings] = await Promise.all([requireSession(), getAppSettings()]);

  const { data: withdrawals } = await supabase
    .from("withdrawals")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50)
    .returns<Withdrawal[]>();

  const list = withdrawals ?? [];
  const inFlight = list.find((w) => w.status === "pending");
  const lastPaypal = list[0]?.paypal_email ?? profile.email;
  const reached = profile.available_points >= settings.minCashoutPoints;

  return (
    <div className="space-y-8">
      <PageHeader title="Cash out" description="PayPal payouts are processed in batches within 24–72h." />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <CardTitle>PayPal</CardTitle>
            <CardDescription>
              <span className="num">{formatPoints(profile.available_points)}</span> points available ·{" "}
              <span className="num font-medium text-money-strong">
                {formatUsd(pointsToUsd(profile.available_points, settings.pointsPerUsd))}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {inFlight && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-pending-soft p-3 text-sm text-pending">
                <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p>
                  <span className="num font-semibold">{formatUsd(inFlight.amount_usd)}</span> to {inFlight.paypal_email} is
                  in the next batch. You can request another cashout once it&apos;s processed.
                </p>
              </div>
            )}

            {!reached && !inFlight && (
              <div className="rounded-lg border border-border p-4">
                <p className="num text-sm">
                  <span className="font-semibold">
                    {formatUsd(pointsToUsd(profile.available_points, settings.pointsPerUsd))}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    / {formatUsd(pointsToUsd(settings.minCashoutPoints, settings.pointsPerUsd))} to PayPal cashout
                  </span>
                </p>
                <Progress className="mt-2.5" value={(profile.available_points / settings.minCashoutPoints) * 100} />
                <p className="num mt-2 text-xs text-muted-foreground">
                  {formatPoints(settings.minCashoutPoints - profile.available_points)} more points needed.
                  {profile.pending_points > 0 && ` ${formatPoints(profile.pending_points)} are still verifying.`}
                </p>
              </div>
            )}

            <CashoutForm
              available={profile.available_points}
              minPoints={settings.minCashoutPoints}
              pointsPerUsd={settings.pointsPerUsd}
              defaultEmail={lastPaypal}
              hasPending={Boolean(inFlight)}
            />
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="size-4 text-slate-500" aria-hidden /> Before you cash out
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm text-slate-600">
              <li>
                <span className="font-medium text-foreground">No fee from us.</span> PayPal may apply its own currency
                conversion if your account isn&apos;t in USD.
              </li>
              <li>
                <span className="font-medium text-foreground">Batches within 24–72h.</span> We review each request
                and send payouts together, usually on business days.
              </li>
              <li>
                <span className="font-medium text-foreground">Points are locked</span> the moment you request. If a
                cashout can&apos;t be sent, they&apos;re refunded to Available with a reason.
              </li>
              <li>
                <span className="font-medium text-foreground">One request at a time.</span> Keeps the queue fair and
                easy to audit.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="text-lg font-semibold tracking-tight">
          Cashout history
        </h2>
        <Card className="mt-3 overflow-hidden">
          {list.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">No cashouts yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Requested</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="hidden sm:table-cell">PayPal</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="whitespace-nowrap text-slate-600">{formatDateTime(w.created_at)}</TableCell>
                    <TableCell className="num text-right">
                      <div className="font-semibold">{formatUsd(w.amount_usd)}</div>
                      <div className="text-xs text-muted-foreground">{formatPoints(w.points)} pts</div>
                    </TableCell>
                    <TableCell className="hidden max-w-[200px] truncate text-slate-600 sm:table-cell">{w.paypal_email}</TableCell>
                    <TableCell>
                      <WithdrawalStatusBadge status={w.status} />
                      {w.status === "paid" && w.processed_at && (
                        <p className="mt-1 text-xs text-muted-foreground">Sent {formatDateTime(w.processed_at)}</p>
                      )}
                      {w.status === "rejected" && w.admin_note && (
                        <p className="mt-1 max-w-[220px] text-xs text-muted-foreground">{w.admin_note}</p>
                      )}
                    </TableCell>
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
