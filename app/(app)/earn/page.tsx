import type { Metadata } from "next";
import Link from "next/link";
import { BalanceHero } from "@/components/app/balance-hero";
import { OfferwallRow } from "@/components/app/offerwall-card";
import { WallSheet } from "@/components/app/wall-sheet";
import { getAppSettings, requireSession } from "@/lib/auth";
import { getOfferwalls, type OfferSection } from "@/lib/offerwalls";
import { TX_LABELS, providerName } from "@/lib/ledger";
import { cn, formatPoints, timeAgo } from "@/lib/utils";
import type { PointTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "Earn" };

const SECTIONS: { id: OfferSection; title: string; hint: string }[] = [
  { id: "surveys", title: "Surveys", hint: "quick, lower pay" },
  { id: "offers", title: "Games & apps", hint: "slower, higher pay" },
];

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
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">Earn</h1>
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
        <div className="rounded-xl border border-brand-line bg-brand-soft px-5 py-4 text-sm">
          <p className="font-semibold text-brand-ink">First time? Here&apos;s how it works.</p>
          <ol className="mt-2 list-inside list-decimal space-y-0.5 text-slate-700">
            <li>Open a partner below. Surveys are the quickest way to start.</li>
            <li>Finish a task. Points show up here as pending, usually within minutes.</li>
            <li>
              After ~{settings.pendingHoldHours}h they&apos;re ready. At {formatPoints(settings.minCashoutPoints)} points you
              can cash out to PayPal.
            </li>
          </ol>
        </div>
      )}

      <section aria-labelledby="tasks-heading">
        <h2 id="tasks-heading" className="text-lg font-semibold">
          Pick where to earn
        </h2>

        {walls.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-card p-8 text-center">
            <p className="font-semibold">No tasks available right now</p>
            <p className="mt-1 text-sm text-slate-600">We&apos;re still connecting partners. Check back soon.</p>
          </div>
        ) : (
          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-card">
            {SECTIONS.map((s) => {
              const items = walls.filter((w) => w.section === s.id);
              if (items.length === 0) return null;
              return (
                <div key={s.id} className="border-b border-border last:border-0">
                  <p className="bg-slate-50 px-4 py-2 text-xs font-medium uppercase tracking-wide text-slate-500 sm:px-5">
                    {s.title} <span className="normal-case tracking-normal text-slate-400">· {s.hint}</span>
                  </p>
                  <ul className="divide-y divide-border">
                    {items.map((w) => (
                      <OfferwallRow
                        key={w.id}
                        id={w.id}
                        name={w.name}
                        blurb={w.blurb}
                        typicalTime={w.typicalTime}
                        typicalReward={w.typicalReward}
                        tile={w.tile}
                        ready={Boolean(w.url)}
                      />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="recent-heading">
        <div className="flex items-end justify-between">
          <h2 id="recent-heading" className="text-lg font-semibold">
            Latest points
          </h2>
          <Link href="/activity" className="text-sm font-medium text-slate-600 hover:text-foreground">
            See all
          </Link>
        </div>
        <div className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {isNew ? (
            <p className="p-5 text-sm text-slate-600">Nothing yet. Finish a task and it shows up here, usually within a few minutes.</p>
          ) : (
            (recent ?? []).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate font-medium">{TX_LABELS[tx.type]}</p>
                  <p className="text-sm text-slate-500">
                    {providerName(tx.provider)} · {timeAgo(tx.created_at)}
                    {tx.status === "pending" && " · pending"}
                  </p>
                </div>
                <span
                  className={cn(
                    "num shrink-0 font-semibold",
                    tx.status === "reversed" && "text-red-600 line-through",
                    tx.status !== "reversed" && tx.points < 0 && "text-slate-500",
                    tx.status === "pending" && "text-slate-500",
                    tx.status === "completed" && tx.points > 0 && "text-brand",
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
              <p className="mt-2 text-sm text-slate-600">
                Only admins see this tile. Add these environment variables and restart the server. The user id is passed
                in automatically, so postbacks credit the right account.
              </p>
              <ul className="mt-4 space-y-1.5 font-mono text-sm">
                {openWall.requiredEnv.map((e) => (
                  <li key={e} className="rounded-xl bg-slate-100 px-3 py-2">
                    {e}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-slate-600">
                Postback URL for the partner: <code className="rounded bg-slate-100 px-1.5 py-0.5">/api/postback/{openWall.id}</code>.
                The README has the full URL with parameters.
              </p>
            </div>
          )}
        </WallSheet>
      )}
    </div>
  );
}
