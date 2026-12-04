import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Info } from "lucide-react";
import { BalanceCards } from "@/components/app/balance-cards";
import { CashoutGoal } from "@/components/app/cashout-goal";
import { StreakBadge } from "@/components/app/streak-badge";
import { OfferwallCard } from "@/components/app/offerwall-card";
import { TxStatusBadge } from "@/components/app/status-badges";
import { Card } from "@/components/ui/card";
import { getAppSettings, requireSession } from "@/lib/auth";
import { getOfferwalls, type OfferCategory } from "@/lib/offerwalls";
import { TX_LABELS, providerName } from "@/lib/ledger";
import { cn, formatPoints, timeAgo } from "@/lib/utils";
import type { PointTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "Earn" };

const FILTERS: { id: "all" | OfferCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "surveys", label: "Surveys" },
  { id: "offers", label: "Offers & games" },
];

function greeting() {
  const h = new Date().getUTCHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function EarnPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [{ profile, supabase, user }, settings] = await Promise.all([requireSession(), getAppSettings()]);

  const [{ data: nextRelease }, { data: recent }] = await Promise.all([
    supabase
      .from("point_transactions")
      .select("release_at")
      .eq("user_id", user.id)
      .eq("status", "pending")
      .order("release_at", { ascending: true })
      .limit(1)
      .maybeSingle<{ release_at: string | null }>(),
    supabase
      .from("point_transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5)
      .returns<PointTransaction[]>(),
  ]);

  const cat = (FILTERS.some((f) => f.id === sp.cat) ? sp.cat : "all") as (typeof FILTERS)[number]["id"];
  const walls = getOfferwalls(user.id, profile.email);
  const visible = cat === "all" ? walls : walls.filter((w) => w.categories.includes(cat));
  const openWall = walls.find((w) => w.id === sp.wall);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{greeting()}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Pick a task below. Rewards post automatically.</p>
        </div>
        <StreakBadge streak={profile.daily_streak} />
      </div>

      <section className="space-y-3" aria-label="Balances">
        <BalanceCards
          available={profile.available_points}
          pending={profile.pending_points}
          pointsPerUsd={settings.pointsPerUsd}
          holdHours={settings.pendingHoldHours}
          nextReleaseAt={nextRelease?.release_at ?? null}
        />
        <CashoutGoal
          available={profile.available_points}
          pending={profile.pending_points}
          minPoints={settings.minCashoutPoints}
          pointsPerUsd={settings.pointsPerUsd}
        />
      </section>

      <section aria-labelledby="tasks-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="tasks-heading" className="text-lg font-semibold tracking-tight">
            Tasks
          </h2>
          <nav aria-label="Filter tasks" className="flex gap-1 rounded-lg bg-muted p-1 text-sm">
            {FILTERS.map((f) => (
              <Link
                key={f.id}
                href={`/earn?cat=${f.id}`}
                scroll={false}
                aria-current={cat === f.id ? "true" : undefined}
                className={cn(
                  "rounded-md px-3 py-1.5 font-medium text-slate-500",
                  cat === f.id && "bg-card text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.08)]",
                )}
              >
                {f.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {visible.map((w) => (
            <OfferwallCard
              key={w.id}
              id={w.id}
              name={w.name}
              blurb={w.blurb}
              categories={w.categories}
              typicalTime={w.typicalTime}
              typicalReward={w.typicalReward}
              ready={Boolean(w.url)}
              active={openWall?.id === w.id}
              cat={cat}
            />
          ))}
        </div>

        {openWall && (
          <div id="wall" className="mt-4 scroll-mt-20">
            {openWall.url ? (
              <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 text-sm">
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <Info className="size-4" aria-hidden />
                    Rewards from {openWall.name} land in Pending, usually within minutes.
                  </p>
                  <a
                    href={openWall.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium hover:underline"
                  >
                    Open in new tab <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                </div>
                <iframe
                  src={openWall.url}
                  title={`${openWall.name} offerwall`}
                  className="h-[78vh] min-h-[560px] w-full bg-white"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </Card>
            ) : (
              <Card className="border-dashed p-6">
                <h3 className="font-semibold">{openWall.name} isn&apos;t connected yet</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Add these environment variables and restart the server. Your user id is passed to the wall
                  automatically, so postbacks credit the right account.
                </p>
                <ul className="mt-3 space-y-1 font-mono text-sm">
                  {openWall.requiredEnv.map((e) => (
                    <li key={e} className="rounded-md bg-muted px-2.5 py-1.5">
                      {e}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-muted-foreground">
                  Postback URL to give the partner:{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5">/api/postback/{openWall.id}</code> — see README.
                </p>
              </Card>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="recent-heading">
        <div className="flex items-center justify-between">
          <h2 id="recent-heading" className="text-lg font-semibold tracking-tight">
            Recent activity
          </h2>
          <Link href="/activity" className="text-sm font-medium text-slate-600 hover:text-foreground">
            View all
          </Link>
        </div>
        <Card className="mt-3 divide-y divide-border">
          {(recent ?? []).length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">
              Nothing yet. Your first completed task will show up here within a few minutes of finishing it.
            </p>
          ) : (
            (recent ?? []).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {TX_LABELS[tx.type]} <span className="font-normal text-muted-foreground">· {providerName(tx.provider)}</span>
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <TxStatusBadge status={tx.status} /> {timeAgo(tx.created_at)}
                  </div>
                </div>
                <span
                  className={cn(
                    "num shrink-0 font-semibold",
                    tx.points < 0 ? "text-slate-500" : tx.status === "pending" ? "text-slate-700" : "text-money-strong",
                    tx.status === "reversed" && "line-through decoration-slate-400",
                  )}
                >
                  {tx.points > 0 ? "+" : "−"}
                  {formatPoints(Math.abs(tx.points))}
                </span>
              </div>
            ))
          )}
        </Card>
      </section>
    </div>
  );
}
