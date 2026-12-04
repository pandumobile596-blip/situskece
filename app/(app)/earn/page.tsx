import type { Metadata } from "next";
import Link from "next/link";
import { Lightbulb } from "lucide-react";
import { BalanceHero } from "@/components/app/balance-hero";
import { OfferwallTile } from "@/components/app/offerwall-card";
import { WallSheet } from "@/components/app/wall-sheet";
import { getAppSettings, requireSession } from "@/lib/auth";
import { getOfferwalls, type OfferSection } from "@/lib/offerwalls";
import { TX_LABELS, providerName } from "@/lib/ledger";
import { cn, formatPoints, timeAgo } from "@/lib/utils";
import type { PointTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "Earn" };

const SECTIONS: { id: OfferSection; title: string; hint: string }[] = [
  { id: "surveys", title: "Surveys", hint: "Quick to finish. Points usually show up within minutes." },
  { id: "offers", title: "Games & apps", hint: "Pay the most. Read what each offer asks before you install." },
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
    <div className="space-y-10">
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
        <div className="flex items-start gap-3 rounded-3xl bg-mint-soft p-5 text-mint-ink">
          <Lightbulb className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">New here? Start with a survey.</p>
            <p className="mt-1 text-sm text-mint-ink/80">
              Surveys pay less but land fast, so you can see how it works. Once you trust it, games are where the bigger
              points are.
            </p>
          </div>
        </div>
      )}

      {walls.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-card p-8 text-center">
          <p className="text-lg font-bold">No tasks available right now</p>
          <p className="mt-1 text-slate-600">We&apos;re setting up our partners. Check back soon.</p>
        </div>
      )}

      {SECTIONS.map((s) => {
        const items = walls.filter((w) => w.section === s.id);
        if (items.length === 0) return null;
        return (
          <section key={s.id} aria-labelledby={`sec-${s.id}`}>
            <h2 id={`sec-${s.id}`} className="text-2xl font-black tracking-[-0.03em]">
              {s.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{s.hint}</p>
            {/* Swipeable row on phones, grid on larger screens */}
            <div className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {items.map((w) => (
                <OfferwallTile
                  key={w.id}
                  id={w.id}
                  name={w.name}
                  tagline={w.tagline}
                  typicalTime={w.typicalTime}
                  typicalReward={w.typicalReward}
                  tile={w.tile}
                  ready={Boolean(w.url)}
                />
              ))}
            </div>
          </section>
        );
      })}

      <section aria-labelledby="recent-heading">
        <div className="flex items-end justify-between">
          <h2 id="recent-heading" className="text-2xl font-black tracking-[-0.03em]">
            Latest points
          </h2>
          <Link href="/activity" className="text-sm font-semibold text-slate-600 hover:text-foreground">
            See all
          </Link>
        </div>
        <div className="mt-4 divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
          {isNew ? (
            <p className="p-5 text-sm text-slate-600">Nothing yet. Finish a task and it shows up here, usually within a few minutes.</p>
          ) : (
            (recent ?? []).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{TX_LABELS[tx.type]}</p>
                  <p className="text-sm text-slate-500">
                    {providerName(tx.provider)} · {timeAgo(tx.created_at)}
                  </p>
                </div>
                <span
                  className={cn(
                    "num shrink-0 rounded-full px-3 py-1 text-sm font-bold",
                    tx.status === "reversed" && "bg-red-50 text-red-700 line-through",
                    tx.status !== "reversed" && tx.points < 0 && "bg-slate-100 text-slate-600",
                    tx.status === "pending" && "bg-amber-50 text-amber-800",
                    tx.status === "completed" && tx.points > 0 && "bg-mint-soft text-mint-ink",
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
