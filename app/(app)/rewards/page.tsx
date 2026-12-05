import type { Metadata } from "next";
import { headers } from "next/headers";
import {
  BadgeCheck,
  CalendarClock,
  Eye,
  Flame,
  HandCoins,
  RotateCcw,
  Timer,
  UserCheck,
  Users,
} from "lucide-react";
import { CopyButton } from "@/components/app/form-bits";
import { Tabs } from "@/components/app/tabs";
import { getAppSettings, requireSession } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { cn, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

export const metadata: Metadata = { title: "Rewards" };

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}

type Tab = "invite" | "streak" | "perks";

export default async function RewardsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tab: Tab = sp.tab === "streak" || sp.tab === "perks" ? sp.tab : "invite";
  const [{ profile, supabase, user }, settings] = await Promise.all([requireSession(), getAppSettings()]);
  const usd = (p: number) => formatUsd(pointsToUsd(p, settings.pointsPerUsd));

  const [{ data: referralCount }, { data: bonusRows }] =
    tab === "invite"
      ? await Promise.all([
          supabase.rpc("my_referral_count"),
          supabase
            .from("point_transactions")
            .select("points, status")
            .eq("user_id", user.id)
            .eq("type", "referral_bonus")
            .neq("status", "reversed"),
        ])
      : [{ data: 0 }, { data: [] as { points: number }[] }];

  return (
    <div className="space-y-6">
      <Tabs
        items={[
          { href: "/rewards", label: "Invite", active: tab === "invite" },
          { href: "/rewards?tab=streak", label: "Streak", active: tab === "streak" },
          { href: "/rewards?tab=perks", label: "Why us", active: tab === "perks" },
        ]}
      />
      {tab === "invite" && (
        <Invite
          referralCode={profile.referral_code}
          earned={(bonusRows ?? []).reduce((sum, r) => sum + Number(r.points), 0)}
          friends={Number(referralCount ?? 0)}
          link={`${await siteUrl()}/signup?ref=${profile.referral_code}`}
          pct={settings.referralBonusPercent}
          holdHours={settings.pendingHoldHours}
          usd={usd}
        />
      )}
      {tab === "streak" && <Streak days={profile.daily_streak} />}
      {tab === "perks" && <Perks min={usd(settings.minCashoutPoints).replace(".00", "")} hold={settings.pendingHoldHours} />}
    </div>
  );
}

function Invite({
  referralCode,
  earned,
  friends,
  link,
  pct,
  holdHours,
  usd,
}: {
  referralCode: string;
  earned: number;
  friends: number;
  link: string;
  pct: number;
  holdHours: number;
  usd: (p: number) => string;
}) {
    return (
      <>
        <section className="relative overflow-hidden rounded-3xl bg-accent p-6 text-accent-ink sm:p-8">
          <Users className="absolute -right-6 -top-6 size-40 opacity-[0.07]" aria-hidden />
          <p className="display text-5xl sm:text-6xl">
            Get {pct}% of
            <br />
            what friends earn
          </p>
          <p className="mt-3 max-w-md opacity-75">
            For as long as they use {APP_NAME}. It comes from us, not from their points. They keep everything.
          </p>
        </section>

        <section className="rounded-3xl bg-card p-5 sm:p-6">
          <p className="font-semibold">Your invite link</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={link}
              aria-label="Your invite link"
              className="h-12 flex-1 truncate rounded-full border border-border bg-raised px-5 font-mono text-sm"
            />
            <CopyButton value={link} label="Copy link" />
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-2 text-sm">
            {[
              ["Your code", referralCode, "font-mono"],
              ["Friends joined", String(friends), "num"],
              ["You earned", usd(earned), "num"],
            ].map(([k, v, c]) => (
              <div key={k} className="rounded-2xl bg-raised px-3 py-3">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className={cn("heading mt-0.5 text-lg", c)}>{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-3xl border border-border p-5 sm:p-6">
          <h2 className="heading text-xl">How it works</h2>
          <ol className="mt-4 space-y-3 text-[15px]">
            {[
              "Send your link to a friend.",
              "They sign up and finish tasks like normal.",
              `Every time they earn, you get ${pct}% on top, e.g. they earn 500 points, you get ${formatPoints(Math.floor(500 * (pct / 100)))}.`,
            ].map((t, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="num heading flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm text-accent-ink">
                  {i + 1}
                </span>
                {t}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted-foreground">
            Bonuses wait the same ~{holdHours}h as normal points. Inviting yourself gets both accounts
            closed.
          </p>
        </section>
      </>
    );
}

function Streak({ days }: { days: number }) {
  const week = Array.from({ length: 7 }, (_, i) => i < Math.min(days, 7));
  return (
    <>
      <section className="rounded-3xl bg-card p-6 text-center sm:p-8">
        <Flame className="mx-auto size-12" aria-hidden />
        <p className="num display mt-3 text-8xl">{days}</p>
        <p className="mt-1 text-lg font-semibold">{days === 1 ? "day in a row" : "days in a row"}</p>
        <ol className="mx-auto mt-6 flex max-w-xs justify-between" aria-label="This week">
          {week.map((on, i) => (
            <li
              key={i}
              className={cn(
                "num flex size-9 items-center justify-center rounded-full text-sm font-bold",
                on ? "bg-accent text-accent-ink" : "border border-border text-muted-foreground",
              )}
            >
              {i + 1}
            </li>
          ))}
        </ol>
      </section>
      <section className="rounded-3xl border border-border p-5 text-[15px] sm:p-6">
        <h2 className="heading text-xl">Why come back daily?</h2>
        <ul className="mt-3 space-y-2 text-muted-foreground">
          <li>Partners add new surveys through the day. The best-paying ones fill up fast.</li>
          <li>Your streak counts each day you open the app. Miss a day and it starts again at 1.</li>
        </ul>
      </section>
    </>
  );
}

function Perks({ min, hold }: { min: string; hold: number }) {
  const perks = [
    { icon: HandCoins, title: `Cash out from ${min}`, body: "Many sites make you reach $10 to $50 first. Here your first payout comes sooner." },
    { icon: BadgeCheck, title: "No fees from us", body: "What the cashout screen says is what we send." },
    { icon: Eye, title: "Pay and time up front", body: "Every task shows what it pays and how long it takes before you start." },
    { icon: Timer, title: `You see the ~${hold}h countdown`, body: "Pending points show exactly when they become yours. No guessing." },
    { icon: CalendarClock, title: "Points never expire", body: "Take a break for months. Your balance is still there." },
    { icon: RotateCcw, title: "Failed cashout? Points come back", body: "If we can't send it, the points return to you with the reason." },
    { icon: UserCheck, title: "A real person checks payouts", body: "That's how we keep the site paying: fraud gets stopped, not you." },
  ];
  return (
    <section aria-label="Why pennyhour" className="grid gap-2.5 sm:grid-cols-2">
      {perks.map(({ icon: Icon, title, body }) => (
        <div key={title} className="flex gap-4 rounded-2xl border border-border bg-card p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-ink">
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-bold">{title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{body}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
