import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CalendarClock, Eye, HandCoins } from "lucide-react";
import { GoalCard } from "@/components/app/goal-card";
import { OfferwallCard } from "@/components/app/offerwall-card";
import { WallSheet } from "@/components/app/wall-sheet";
import { getAppSettings, requireSession } from "@/lib/auth";
import { getOfferwalls } from "@/lib/offerwalls";
import { TX_LABELS, providerName } from "@/lib/ledger";
import { cn, formatPoints, formatUsd, pointsToUsd, timeAgo } from "@/lib/utils";
import type { PointTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "Earn" };

export default async function EarnPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [{ profile, supabase, user }, settings] = await Promise.all([requireSession(), getAppSettings()]);
  const isAdmin = profile.role === "admin";

  const [{ data: nextRelease }, { data: recent }, { count: cashouts }] = await Promise.all([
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
    supabase
      .from("withdrawals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .neq("status", "rejected"),
  ]);

  // Users only see walls that work. Admins also see the ones still missing config.
  const walls = getOfferwalls(user.id, profile.email).filter((w) => w.url || isAdmin);
  const openWall = walls.find((w) => w.id === sp.wall);
  const isNew = (recent ?? []).length === 0;

  const min = formatUsd(pointsToUsd(settings.minCashoutPoints, settings.pointsPerUsd)).replace(".00", "");
  // Reasons to stay, all of them true and enforced by the app.
  const perks = [
    { icon: HandCoins, text: `Cash out from ${min}` },
    { icon: BadgeCheck, text: "No fees from us" },
    { icon: Eye, text: "Pay shown before you start" },
    { icon: CalendarClock, text: "Points never expire" },
  ];
  const surveys = walls.filter((w) => w.section === "surveys");
  const offers = walls.filter((w) => w.section === "offers");

  return (
    <div className="space-y-8">
      <GoalCard
        available={profile.available_points}
        pending={profile.pending_points}
        minPoints={settings.minCashoutPoints}
        pointsPerUsd={settings.pointsPerUsd}
        holdHours={settings.pendingHoldHours}
        nextReleaseAt={nextRelease?.release_at ?? null}
        first={(cashouts ?? 0) === 0}
      />

      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
        {perks.map(({ icon: Icon, text }) => (
          <li key={text} className="flex shrink-0 items-center gap-2 rounded-full border border-border px-3.5 py-2 text-sm font-semibold">
            <Icon className="size-4 text-muted-foreground" aria-hidden /> {text}
          </li>
        ))}
      </ul>

      {isNew && (
        <section aria-labelledby="start-heading" className="rounded-3xl bg-card p-5">
          <h2 id="start-heading" className="heading text-xl">
            How it works
          </h2>
          <ol className="mt-4 space-y-3">
            {[
              "Open a task below. Surveys are the quickest start.",
              "Finish it. Points show up as pending within minutes.",
              `After ~${settings.pendingHoldHours}h they're yours. Cash out from ${min}.`,
            ].map((t, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="num heading flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm text-accent-ink">
                  {i + 1}
                </span>
                <span className="text-[15px] leading-snug">{t}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {walls.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-border px-6 py-12 text-center">
          <EmptyEyes />
          <p className="heading mt-5 text-xl">Uh-oh, no tasks yet</p>
          <p className="mt-1 text-muted-foreground">We&apos;re connecting our partners. Check back soon.</p>
        </div>
      ) : (
        [
          { id: "surveys", title: "Surveys", hint: "Quick, smaller pay", items: surveys },
          { id: "offers", title: "Games & apps", hint: "Slower, bigger pay", items: offers },
        ]
          .filter((g) => g.items.length > 0)
          .map((g) => (
            <section key={g.id} aria-labelledby={`${g.id}-heading`}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 id={`${g.id}-heading`} className="heading text-2xl">
                  {g.title}
                </h2>
                <p className="text-sm text-muted-foreground">{g.hint}</p>
              </div>
              <div className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:px-0 lg:grid-cols-4">
                {g.items.map((w) => (
                  <div key={w.id} className="w-[46%] shrink-0 snap-start md:w-auto">
                    <OfferwallCard
                      id={w.id}
                      name={w.name}
                      tagline={w.tagline}
                      typicalTime={w.typicalTime}
                      typicalReward={w.typicalReward}
                      art={w.art}
                      ready={Boolean(w.url)}
                    />
                  </div>
                ))}
              </div>
            </section>
          ))
      )}

      <section aria-labelledby="recent-heading">
        <div className="flex items-end justify-between">
          <h2 id="recent-heading" className="heading text-2xl">
            Recent points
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

/** Two round eyes looking at nothing. Friendlier than a warning icon for "nothing here yet". */
function EmptyEyes() {
  return (
    <svg viewBox="0 0 120 48" className="h-12 w-32" aria-hidden fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
      <path d="M4 24h14M102 24h14M50 24h20" />
      <circle cx="34" cy="24" r="17" />
      <circle cx="86" cy="24" r="17" />
      <path d="M34 19v8M86 19v8" />
    </svg>
  );
}
