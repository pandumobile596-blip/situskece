import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock3, Sparkles } from "lucide-react";
import { CashoutForm } from "@/components/app/cashout-form";
import { WithdrawalStatusBadge } from "@/components/app/status-badges";
import { Tabs } from "@/components/app/tabs";
import { getAppSettings, requireSession } from "@/lib/auth";
import { cn, formatDateTime, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";
import type { Withdrawal } from "@/lib/types";

export const metadata: Metadata = { title: "Cash out" };

export default async function CashoutPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tab = sp.tab === "history" ? "history" : "cashout";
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
  const usd = (p: number) => formatUsd(pointsToUsd(p, settings.pointsPerUsd));
  const available = profile.available_points;
  const min = settings.minCashoutPoints;
  const reached = available >= min;
  const firstTime = !list.some((w) => w.status !== "rejected");

  // Three sizes, starting at the minimum. Tapping one fills in the form below.
  const amounts = [min, min * 2, min * 5];
  const picked = Number.parseInt(sp.amount ?? "", 10);
  const selected = amounts.includes(picked) && picked <= available ? picked : undefined;

  return (
    <div className="space-y-7">
      <Tabs
        items={[
          { href: "/cashout", label: "Cash out", active: tab === "cashout" },
          { href: "/cashout?tab=history", label: "My withdrawals", active: tab === "history", count: list.length },
        ]}
      />

      {tab === "cashout" ? (
        <>
          <section className="py-4 text-center" aria-label="Balance">
            <p className="text-lg text-muted-foreground">Available to withdraw</p>
            <p className="num heading mt-1 text-7xl sm:text-8xl">{usd(available)}</p>
            <p className="num mt-2 text-sm text-muted-foreground">
              {formatPoints(available)} points
              {profile.pending_points > 0 && ` · ${usd(profile.pending_points)} still on the way`}
            </p>
          </section>

          {inFlight && (
            <div className="flex items-start gap-3 rounded-2xl bg-card p-4 text-sm">
              <Clock3 className="mt-0.5 size-5 shrink-0" aria-hidden />
              <p>
                <span className="num font-bold">{formatUsd(inFlight.amount_usd)}</span> is on its way to{" "}
                {inFlight.paypal_email}. It usually lands within 24 to 72 hours. You can ask for the next one after
                that.
              </p>
            </div>
          )}

          <section aria-labelledby="paypal-heading">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="paypal-heading" className="heading text-2xl">
                PayPal
              </h2>
              <p className="text-sm text-muted-foreground">No fee from us</p>
            </div>
            <ul className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:px-0">
              {amounts.map((pts) => {
                const can = available >= pts && !inFlight;
                const pct = Math.min(100, (available / pts) * 100);
                const isSel = selected === pts;
                const body = (
                  <>
                    <p className="num heading py-3 text-center text-2xl">{usd(pts).replace(".00", "")}</p>
                    <div className="mx-3 flex h-24 flex-col items-center justify-center rounded-2xl bg-white text-[#0b0b0c]">
                      <span className="heading text-3xl italic tracking-tight">PayPal</span>
                      <span className="mt-1.5 rounded-full border border-[#0b0b0c]/20 px-2.5 py-0.5 text-xs font-semibold">
                        {formatPoints(pts)} points
                      </span>
                    </div>
                    <div className="px-4 pb-4 pt-3">
                      {can ? (
                        <p className="flex items-center justify-center gap-1.5 text-sm font-bold">
                          {isSel ? <Check className="size-4" aria-hidden /> : null}
                          {isSel ? "Selected" : "Tap to choose"}
                        </p>
                      ) : (
                        <>
                          <p className="num text-center text-sm">
                            <span className="font-bold">{usd(Math.min(available, pts))}</span>
                            <span className="text-muted-foreground"> / {usd(pts)}</span>
                          </p>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                          </div>
                        </>
                      )}
                    </div>
                  </>
                );
                const cls = cn(
                  "block w-[62%] shrink-0 snap-start rounded-3xl border bg-card md:w-auto",
                  isSel ? "border-foreground" : "border-border",
                  can && "transition-colors hover:border-foreground/50",
                );
                return (
                  <li key={pts} className={cls}>
                    {can ? (
                      <Link href={`/cashout?amount=${pts}#form`} scroll={false} className="block">
                        {body}
                      </Link>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {!reached && !inFlight && (
            <Link
              href="/earn"
              className="flex items-center gap-3 rounded-full bg-card px-5 py-3.5 text-[15px] transition-colors hover:bg-raised"
            >
              <Sparkles className="size-5 shrink-0" aria-hidden />
              <span>
                Earn <span className="num font-bold">{usd(min - available)}</span> more to make your{" "}
                {firstTime ? "first " : ""}cashout
              </span>
            </Link>
          )}

          {(reached || inFlight) && (
            <section id="form" aria-label="Cashout details" className="scroll-mt-24 rounded-3xl bg-card p-5 sm:p-6">
              <CashoutForm
                key={selected ?? "all"}
                available={available}
                minPoints={min}
                pointsPerUsd={settings.pointsPerUsd}
                defaultEmail={lastPaypal}
                hasPending={Boolean(inFlight)}
                initialPoints={selected}
              />
            </section>
          )}

          <section aria-labelledby="know-heading" className="rounded-3xl border border-border p-5 sm:p-6">
            <h2 id="know-heading" className="heading text-xl">
              Good to know
            </h2>
            <ul className="mt-4 grid gap-4 text-sm text-muted-foreground sm:grid-cols-2">
              {[
                ["Arrives in 24 to 72 hours", "A person checks each request, then we send them in batches."],
                ["We don't charge a fee", "PayPal might, if your account isn't in US dollars."],
                ["Something wrong? Points come back", "If we can't send it, you get the points back and we tell you why."],
                ["One cashout at a time", "Ask for the next one once the current one is sent."],
              ].map(([t, d]) => (
                <li key={t}>
                  <span className="block font-semibold text-foreground">{t}</span>
                  {d}
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section aria-label="My withdrawals" className="space-y-2.5">
          {list.length === 0 ? (
            <div className="rounded-3xl border border-border p-8 text-center">
              <p className="heading text-xl">No cashouts yet</p>
              <p className="mt-1 text-muted-foreground">Your first one shows up here, with its status.</p>
            </div>
          ) : (
            list.map((w) => (
              <div key={w.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
                <span className="num heading shrink-0 rounded-xl bg-raised px-3 py-2 text-lg">
                  {formatUsd(w.amount_usd)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{w.paypal_email}</p>
                  <p className="text-sm text-muted-foreground">
                    {w.status === "paid" && w.processed_at
                      ? `Sent ${formatDateTime(w.processed_at)}`
                      : `Asked ${formatDateTime(w.created_at)}`}
                  </p>
                  {w.status === "rejected" && w.admin_note && (
                    <p className="mt-1 text-sm text-muted-foreground">Why: {w.admin_note}</p>
                  )}
                </div>
                <WithdrawalStatusBadge status={w.status} />
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
