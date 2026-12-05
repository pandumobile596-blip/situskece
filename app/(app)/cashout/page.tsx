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
      <PageHeader title="Cash out" description="Straight to PayPal. No fee from us." />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card className="rounded-3xl border-0">
          <CardHeader className="p-6 pb-0">
            <CardTitle className="font-sans text-base font-semibold text-muted-foreground">Ready to cash out</CardTitle>
            <CardDescription>
              <span className="num heading block text-5xl text-money sm:text-6xl">
                {formatUsd(pointsToUsd(profile.available_points, settings.pointsPerUsd))}
              </span>
              <span className="num">{formatPoints(profile.available_points)} points ready to cash out</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 p-6">
            {inFlight && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-pending-soft p-4 text-sm text-pending">
                <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p>
                  <span className="num font-semibold">{formatUsd(inFlight.amount_usd)}</span> is on its way to{" "}
                  {inFlight.paypal_email}. You can ask for the next one after it arrives.
                </p>
              </div>
            )}

            {!reached && !inFlight && (
              <div className="rounded-2xl bg-raised p-4">
                <p className="num text-sm">
                  <span className="font-semibold">
                    {formatUsd(pointsToUsd(profile.available_points, settings.pointsPerUsd))}
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    of the {formatUsd(pointsToUsd(settings.minCashoutPoints, settings.pointsPerUsd))} minimum
                  </span>
                </p>
                <Progress
                  className="mt-2.5 bg-background"
                  barClassName="bg-lime"
                  value={(profile.available_points / settings.minCashoutPoints) * 100}
                />
                <p className="num mt-2 text-xs text-muted-foreground">
                  {formatPoints(settings.minCashoutPoints - profile.available_points)} more points to go.
                  {profile.pending_points > 0 && ` ${formatPoints(profile.pending_points)} pending points will help.`}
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

        <Card className="h-fit rounded-3xl border-0">
          <CardHeader className="p-6 pb-0">
            <CardTitle className="flex items-center gap-2">
              <Info className="size-4 text-muted-foreground" aria-hidden /> Good to know
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <ul className="space-y-4 text-sm text-muted-foreground">
              <li>
                <span className="block font-semibold text-foreground">Arrives in 24 to 72 hours</span>
                A person checks each request, then we send them in batches. Weekends can be slower.
              </li>
              <li>
                <span className="block font-semibold text-foreground">We don&apos;t charge a fee</span>
                PayPal might, if your account isn&apos;t in US dollars.
              </li>
              <li>
                <span className="block font-semibold text-foreground">Something wrong? You get the points back</span>
                If we can&apos;t send it, the points return to your balance and we tell you why.
              </li>
              <li>
                <span className="block font-semibold text-foreground">One cashout at a time</span>
                You can ask for the next one once the current one is sent.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <section aria-labelledby="history-heading">
        <h2 id="history-heading" className="heading text-2xl">
          Past cashouts
        </h2>
        <Card className="mt-4 overflow-hidden rounded-3xl border-0">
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
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(w.created_at)}</TableCell>
                    <TableCell className="num text-right">
                      <div className="font-semibold">{formatUsd(w.amount_usd)}</div>
                      <div className="text-xs text-muted-foreground">{formatPoints(w.points)} pts</div>
                    </TableCell>
                    <TableCell className="hidden max-w-[200px] truncate text-muted-foreground sm:table-cell">{w.paypal_email}</TableCell>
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
