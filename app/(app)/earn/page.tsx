import type { Metadata } from "next";
import Link from "next/link";
import { BalanceHero } from "@/components/app/balance-hero";
import { OfferwallCard } from "@/components/app/offerwall-card";
import { WallSheet } from "@/components/app/wall-sheet";
import { getAppSettings, requireSession } from "@/lib/auth";
import { getOfferwalls } from "@/lib/offerwalls";
import { TX_LABELS, providerName } from "@/lib/ledger";
import { cn, formatPoints, timeAgo } from "@/lib/utils";
import type { PointTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "Earn" };

export default async function EarnPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [{ profile, supabase, user }, settings] = await Promise.all([requireSession(), getAppSettings()]);
  const isAdmin = profile.role === "admin";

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

  // Users only see walls that work. Admins also see the ones still missing config.
  const walls = getOfferwalls(user.id, profile.email).filter((w) => w.url || isAdmin);
  const openWall = walls.find((w) => w.id === sp.wall);
  const isNew = (recent ?? []).length === 0;

  return (
    <div className="space-y-10">
      <h1 className="heading text-3xl sm:text-4xl">Earn</h1>
      <BalanceHero
        available={profile.available_points}
        pending={profile.pending_points}
        minPoints={settings.minCashoutPoints}
        pointsPerUsd={settings.pointsPerUsd}
        holdHours={settings.pendingHoldHours}
        nextReleaseAt={nextRelease?.release_at ?? null}
        streak={profile.daily_streak}
      />

      {isNew && (
        <section aria-labelledby="start-heading" className="rounded-3xl border border-money/30 bg-money-soft p-5 sm:p-6">
          <h2 id="start-heading" className="heading text-xl">
            New here? It&apos;s three steps.
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              "Open a task below. Surveys are the quickest start.",
              "Finish it. Points show up as pending within minutes.",
              `After ~${settings.pendingHoldHours}h they're ready. Cash out from ${formatPoints(settings.minCashoutPoints)} points.`,
            ].map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className="num heading flex size-8 shrink-0 items-center justify-center rounded-full bg-lime text-sm text-lime-ink">
                  {i + 1}
                </span>
                <span className="text-sm leading-snug">{t}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="tasks-heading">
        <div className="flex items-end justify-between gap-3">
          <h2 id="tasks-heading" className="heading text-2xl">
            Pick a task
          </h2>
          {walls.length > 0 && <p className="text-sm text-muted-foreground">Time and reward shown up front</p>}
        </div>

        {walls.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-input p-10 text-center">
            <p className="heading text-xl">No tasks yet</p>
            <p className="mt-1 text-muted-foreground">We&apos;re connecting our partners. Check back soon.</p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {walls.map((w) => (
              <OfferwallCard
                key={w.id}
                id={w.id}
                name={w.name}
                tagline={w.tagline}
                typicalTime={w.typicalTime}
                typicalReward={w.typicalReward}
                art={w.art}
                ready={Boolean(w.url)}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="recent-heading">
        <div className="flex items-end justify-between">
          <h2 id="recent-heading" className="heading text-2xl">
            Latest points
          </h2>
          <Link href="/activity" className="text-sm font-semibold text-muted-foreground hover:text-foreground">
            See all
          </Link>
        </div>
        <div className="mt-4 divide-y divide-border overflow-hidden rounded-3xl bg-card">
          {isNew ? (
            <p className="p-6 text-muted-foreground">
              Nothing yet. Finish a task and it shows up here, usually within a few minutes.
            </p>
          ) : (
            (recent ?? []).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{TX_LABELS[tx.type]}</p>
                  <p className="text-sm text-muted-foreground">
                    {providerName(tx.provider)} · {timeAgo(tx.created_at)}
                    {tx.status === "pending" && " · pending"}
                  </p>
                </div>
                <span
                  className={cn(
                    "num shrink-0 rounded-full px-3 py-1 text-sm font-bold",
                    tx.status === "reversed" && "bg-destructive-soft text-destructive line-through",
                    tx.status === "pending" && "bg-pending-soft text-pending",
                    tx.status === "completed" && tx.points > 0 && "bg-money-soft text-money",
                    tx.status === "completed" && tx.points < 0 && "bg-muted text-muted-foreground",
                  )}
                >
                  {tx.points > 0 ? "+" : "−"}
                  {formatPoints(Math.abs(tx.points))}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      {openWall && (
        <WallSheet title={openWall.name} closeHref="/earn" externalUrl={openWall.url}>
          {openWall.url ? (
            <iframe
              src={openWall.url}
              title={`${openWall.name} tasks`}
              className="size-full bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="mx-auto max-w-lg p-6">
              <p className="text-lg font-bold">{openWall.name} isn&apos;t connected yet</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Only admins see this tile. Add these environment variables and restart the server. The user id is passed
                in automatically, so postbacks credit the right account.
              </p>
              <ul className="mt-4 space-y-1.5 font-mono text-sm">
                {openWall.requiredEnv.map((e) => (
                  <li key={e} className="rounded-xl bg-muted px-3 py-2">
                    {e}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">
                Postback URL for the partner: <code className="rounded bg-muted px-1.5 py-0.5">/api/postback/{openWall.id}</code>.
                The README has the full URL with parameters.
              </p>
            </div>
          )}
        </WallSheet>
      )}
    </div>
  );
}
