import Link from "next/link";
import { ArrowRight, BadgeCheck, CircleDollarSign, ClipboardList, Clock3, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { PayoutTicker } from "@/components/app/payout-ticker";
import { Button } from "@/components/ui/button";
import { getAppSettings, getSession } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

// The payout ticker and header depend on live data / the session.
export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [session, settings] = await Promise.all([getSession(), getAppSettings()]);
  const min = formatUsd(pointsToUsd(settings.minCashoutPoints, settings.pointsPerUsd));

  const faqs = [
    {
      q: "Where does the money come from?",
      a: `Market-research firms and app publishers pay our partners (like CPX Research and BitLabs) for genuine responses and new users. The partner pays us, and we pass the reward on to you as points. ${formatPoints(settings.pointsPerUsd)} points always equal $1.00.`,
    },
    {
      q: "Why are some points “Pending”?",
      a: `Partners can reverse a task for a few days after it's reported — for example if a survey response fails a quality check. New rewards verify for about ${settings.pendingHoldHours} hours before they become available, so your Available balance is money you can actually cash out.`,
    },
    {
      q: "How and when do I get paid?",
      a: `Once you have ${min} available, request a cashout to your PayPal email. We send payouts in batches, usually within 24–72 hours. We don't charge a fee.`,
    },
    {
      q: "Why did a survey end after a few questions?",
      a: "Surveys look for specific groups of people. If you're not in the group they need, the survey ends early (a “screen-out”). It's normal and isn't a mark against your account.",
    },
    {
      q: "What gets an account closed?",
      a: "Multiple accounts, VPNs or proxies, automated tools, and random or inconsistent survey answers. Partners detect these and reverse the rewards, and we may decline cashouts linked to them.",
    },
  ];

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          {session ? (
            <Button asChild>
              <Link href="/earn">
                Open dashboard <ArrowRight />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Create account</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <PayoutTicker />

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-slate-600">
            <BadgeCheck className="size-3.5 text-money" aria-hidden />
            PayPal cashouts from {min}
          </p>
          <h1 className="mt-5 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-5xl">
            Turn spare minutes into PayPal cash.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-600">
            Answer surveys and try apps from vetted research partners. Every point is logged in a ledger you can
            check, and cashouts go out to PayPal in batches.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" variant="money">
              <Link href={session ? "/earn" : "/signup"}>
                {session ? "Go to your dashboard" : "Start earning — it's free"}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#how-it-works">See how it works</a>
            </Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            No card required. {formatPoints(settings.pointsPerUsd)} points = $1.00.
          </p>
        </div>

        {/* A plain "statement" card instead of an illustration */}
        <div className="relative mx-auto w-full max-w-sm">
          <div className="rounded-2xl border border-border bg-card shadow-[0_1px_0_#E5E7EB,0_12px_32px_-12px_rgba(15,23,42,0.18)]">
            <div className="border-b border-border p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Example balance</p>
              <p className="num mt-2 text-4xl font-semibold tracking-tight text-money-strong">$3.50</p>
              <div className="mt-4 h-2.5 rounded-full bg-slate-100">
                <div className="h-full w-[70%] rounded-full bg-money" />
              </div>
              <p className="num mt-2 text-xs text-muted-foreground">$3.50 / $5.00 to PayPal cashout</p>
            </div>
            <ul className="divide-y divide-border text-sm">
              {[
                { t: "Consumer habits survey", s: "Verifying — clears in ~48h", p: "+120", pending: true },
                { t: "Grocery app, reach level 5", s: "Verified", p: "+230", pending: false },
                { t: "Quick poll · 2 min", s: "Verified", p: "+20", pending: false },
              ].map((r) => (
                <li key={r.t} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <p className="font-medium">{r.t}</p>
                    <p className={r.pending ? "text-xs text-pending" : "text-xs text-muted-foreground"}>{r.s}</p>
                  </div>
                  <span className={`num font-semibold ${r.pending ? "text-slate-500" : "text-money-strong"}`}>{r.p}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: ClipboardList,
                title: "Pick a task",
                body: "Browse surveys and app offers. Each one shows the reward and a time estimate before you start.",
              },
              {
                icon: Clock3,
                title: "Points verify",
                body: `Rewards land in Pending the moment the partner reports them, then move to Available after ~${settings.pendingHoldHours}h.`,
              },
              {
                icon: CircleDollarSign,
                title: "Cash out to PayPal",
                body: `From ${min}. Processed in batches within 24–72h, with no fee from us.`,
              },
            ].map((s, i) => (
              <li key={s.title} className="rounded-xl border border-border p-5">
                <div className="flex items-center gap-3">
                  <span className="num flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <s.icon className="size-5 text-slate-500" aria-hidden />
                </div>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Transparency */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">The numbers, upfront</h2>
            <p className="mt-3 text-slate-600">
              No mystery multipliers or expiring coins. Here&apos;s exactly how {APP_NAME} works.
            </p>
            <dl className="mt-6 divide-y divide-border rounded-xl border border-border bg-card text-sm">
              {[
                ["Point value", `${formatPoints(settings.pointsPerUsd)} points = $1.00`],
                ["Minimum cashout", `${formatPoints(settings.minCashoutPoints)} points (${min})`],
                ["Verification hold", `~${settings.pendingHoldHours} hours`],
                ["Payout method", "PayPal"],
                ["Payout timing", "Batches within 24–72h"],
                ["Fees", "None from us"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="num text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-money" aria-hidden />
              Rewards are credited by signed server-to-server callbacks from our partners — never by your browser.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
            <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
              {faqs.map((f) => (
                <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {f.q}
                    <span className="text-slate-400 transition-transform group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Your first {min} is closer than you think.</h2>
            <p className="mt-1 text-slate-600">Create an account in under a minute.</p>
          </div>
          <Button asChild size="lg" variant="money">
            <Link href={session ? "/earn" : "/signup"}>{session ? "Open dashboard" : "Create free account"}</Link>
          </Button>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
        <p>
          © {new Date().getFullYear()} {APP_NAME}. Rewards are paid by third-party partners; availability varies by country.
        </p>
        <p>18+ only · One account per person</p>
      </footer>
    </div>
  );
}
