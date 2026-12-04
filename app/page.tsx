import Link from "next/link";
import { ClipboardList, Eye, Gamepad2, Hourglass, Receipt, Smartphone, UserCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { PayoutTicker } from "@/components/app/payout-ticker";
import { HeroSignup } from "@/components/landing/hero-signup";
import { PointsCalculator } from "@/components/landing/points-calculator";
import { Button } from "@/components/ui/button";
import { getAppSettings, getSession } from "@/lib/auth";
import { APP_NAME } from "@/lib/config";
import { formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

// The payout ticker and header depend on live data / the session.
export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [session, settings] = await Promise.all([getSession(), getAppSettings()]);
  const min = formatUsd(pointsToUsd(settings.minCashoutPoints, settings.pointsPerUsd)).replace(".00", "");
  const rate = `${formatPoints(settings.pointsPerUsd)} points = $1`;

  const ways = [
    {
      icon: ClipboardList,
      title: "Surveys",
      body: "Answer questions about things you buy and use.",
      time: "5 to 20 min",
      pay: "50 to 300 pts",
      note: "Some end early if you're not who they're looking for. Annoying, but normal.",
    },
    {
      icon: Gamepad2,
      title: "Games",
      body: "Install a game and reach the level the task asks for.",
      time: "A few days",
      pay: "500 to 5,000+ pts",
      note: "Pays the most, takes the longest. Only pick games you'd actually play.",
    },
    {
      icon: Smartphone,
      title: "Apps & trials",
      body: "Sign up for an app or service and use it once.",
      time: "5 to 30 min",
      pay: "100 to 2,000 pts",
      note: "Read the requirements first. Most only count new accounts.",
    },
  ];

  const faqs = [
    {
      q: "Is this legit?",
      a: `Yes, but it's not magic. Our partners (CPX Research and BitLabs) pay us when you finish a task, and we pass most of it to you as points. ${rate}, always. You cash out to PayPal from ${min}.`,
    },
    {
      q: "Why are my points “pending”?",
      a: `A partner can cancel a task for a few days after reporting it, usually because a survey answer failed a quality check. So new points wait about ${settings.pendingHoldHours} hours before you can cash them out. After that they're yours.`,
    },
    {
      q: "How long does a PayPal cashout take?",
      a: "We send payouts in batches, usually within 24 to 72 hours. We don't charge a fee. PayPal might, if your account is in a currency other than USD.",
    },
    {
      q: "A survey kicked me out after two minutes. Did I do something wrong?",
      a: "No. Surveys look for specific groups of people, and if you're not in the group they end early. It happens to everyone and doesn't count against you.",
    },
    {
      q: "What gets an account banned?",
      a: "More than one account per person, VPNs, bots, and clicking random answers. Partners catch this and take the points back, and we won't pay out on them.",
    },
  ];

  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1.5">
          {session ? (
            <Button asChild variant="money">
              <Link href="/earn">Open dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Sign up</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      {/* ── Hero: understood in 3 seconds ── */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 md:pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:pb-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-mint-soft px-3 py-1 text-sm font-semibold text-mint-ink">
            <span className="size-1.5 rounded-full bg-money" aria-hidden />
            PayPal cashouts from {min}
          </p>
          <h1 className="mt-5 text-[2.9rem] font-black leading-[0.98] tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl">
            Get paid for surveys and games.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
            Every task shows what it pays before you start. Finish it, the points land in your account, and you cash
            out to PayPal once you have {min}.
          </p>
          <div className="mt-8">
            {session ? (
              <Button asChild variant="money" size="xl">
                <Link href="/earn">Go to your tasks</Link>
              </Button>
            ) : (
              <HeroSignup />
            )}
          </div>
          <p className="mt-4 text-sm text-slate-500">Free to join. 18+ only. No card needed.</p>
        </div>

        {/* What the product looks like, not an illustration */}
        <div className="relative mx-auto w-full max-w-[340px]" aria-label="Example of the dashboard">
          <div className="rounded-[2.2rem] border border-slate-200 bg-slate-100 p-2.5 shadow-[0_30px_60px_-30px_rgba(15,23,42,0.45)]">
            <div className="overflow-hidden rounded-[1.8rem] bg-background">
              <div className="m-2.5 rounded-[1.4rem] bg-primary p-5 text-white">
                <p className="text-xs font-medium text-slate-400">Available</p>
                <p className="num mt-1 text-4xl font-bold tracking-tight">$3.50</p>
                <div className="mt-4 h-2 rounded-full bg-white/15">
                  <div className="h-full w-[70%] rounded-full bg-mint" />
                </div>
                <p className="num mt-2 text-xs text-slate-400">$1.50 more to cash out</p>
              </div>
              <ul className="space-y-2 px-2.5 pb-3">
                {[
                  { t: "Shopping habits survey", m: "12 min", p: "+120", tag: "Survey" },
                  { t: "Reach level 10 in a puzzle game", m: "2 to 3 days", p: "+900", tag: "Game" },
                  { t: "Quick poll", m: "2 min", p: "+20", tag: "Survey" },
                ].map((r) => (
                  <li key={r.t} className="flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3 ring-1 ring-border">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{r.t}</p>
                      <p className="text-xs text-slate-500">
                        {r.tag} · {r.m}
                      </p>
                    </div>
                    <span className="num shrink-0 rounded-full bg-mint-soft px-2.5 py-1 text-sm font-bold text-mint-ink">{r.p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-slate-400">Example dashboard</p>
        </div>
      </section>

      <PayoutTicker />

      {/* ── Ways to earn ── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="max-w-xl text-4xl font-black leading-[1.02] tracking-[-0.03em] sm:text-5xl">Pick how you want to earn.</h2>
        <p className="mt-4 max-w-lg text-lg text-slate-600">Three kinds of tasks. Here&apos;s what each one is really like.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {ways.map((w) => (
            <article key={w.title} className="flex flex-col rounded-3xl border border-border bg-card p-6">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-white">
                <w.icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-5 text-xl font-bold tracking-tight">{w.title}</h3>
              <p className="mt-1.5 text-slate-600">{w.body}</p>
              <dl className="mt-5 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-2xl bg-slate-100 px-3 py-2.5">
                  <dt className="text-xs text-slate-500">Takes</dt>
                  <dd className="num font-semibold">{w.time}</dd>
                </div>
                <div className="rounded-2xl bg-mint-soft px-3 py-2.5">
                  <dt className="text-xs text-mint-ink/70">Usually pays</dt>
                  <dd className="num font-semibold text-mint-ink">{w.pay}</dd>
                </div>
              </dl>
              <p className="mt-4 text-sm text-slate-500">{w.note}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Calculator ── */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl font-black leading-[1.02] tracking-[-0.03em] sm:text-5xl">Know exactly what you&apos;ll get.</h2>
            <p className="mt-4 max-w-md text-lg text-slate-600">
              Points don&apos;t expire and their value never changes. {rate}. Type a number and see.
            </p>
            <ul className="mt-8 space-y-3 text-slate-700">
              <li className="flex gap-3">
                <span className="num font-bold text-slate-400">01</span> Finish a task.
              </li>
              <li className="flex gap-3">
                <span className="num font-bold text-slate-400">02</span> Points show up as pending, then become available
                after ~{settings.pendingHoldHours}h.
              </li>
              <li className="flex gap-3">
                <span className="num font-bold text-slate-400">03</span> At {min}, send them to your PayPal.
              </li>
            </ul>
          </div>
          <PointsCalculator pointsPerUsd={settings.pointsPerUsd} minPoints={settings.minCashoutPoints} />
        </div>
      </section>

      {/* ── The honest part ── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="max-w-2xl text-4xl font-black leading-[1.02] tracking-[-0.03em] sm:text-5xl">
          Fair question: why would anyone pay you?
        </h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            {
              t: "Companies pay to reach people.",
              b: "Game studios and research firms spend a fortune on ads to find new players and opinions. Some of that budget goes to you instead.",
            },
            {
              t: "We take a cut. You get the rest.",
              b: "The partner pays us for each task you finish. We keep part of it. What's left is the reward you see on the task, before you start.",
            },
            {
              t: "It won't replace your job.",
              b: "Most people make a few dollars a week in spare time. Games can pay more if you stick with them. Anyone promising more is lying to you.",
            },
          ].map((x, i) => (
            <div key={x.t} className="border-t-2 border-primary pt-5">
              <p className="num text-sm font-bold text-slate-400">0{i + 1}</p>
              <h3 className="mt-2 text-xl font-bold tracking-tight">{x.t}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{x.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Trust ── */}
      <section className="bg-primary text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="max-w-xl text-4xl font-black leading-[1.02] tracking-[-0.03em] sm:text-5xl">
            Built so nobody can cheat it. Including us.
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: Hourglass,
                t: `Points wait ${settings.pendingHoldHours} hours`,
                b: "Partners can cancel a task if they spot fraud. The wait means what's in your available balance is really yours.",
              },
              {
                icon: Receipt,
                t: "Every point has a receipt",
                b: "Your activity page lists every point in and out, with the partner's transaction ID. Nothing gets edited quietly.",
              },
              {
                icon: UserCheck,
                t: "A person checks each cashout",
                b: "We look at every payout before it goes out, then send them through PayPal in batches.",
              },
            ].map((x) => (
              <div key={x.t} className="rounded-3xl bg-white/[0.06] p-6 ring-1 ring-white/10">
                <x.icon className="size-6 text-mint" aria-hidden />
                <h3 className="mt-4 text-lg font-bold">{x.t}</h3>
                <p className="mt-2 leading-relaxed text-slate-300">{x.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="text-4xl font-black leading-[1.02] tracking-[-0.03em] sm:text-5xl">Still not sure?</h2>
          <p className="mt-4 text-lg text-slate-600">Good. Here are straight answers.</p>
        </div>
        <div className="divide-y divide-border border-y border-border">
          {faqs.map((f) => (
            <details key={f.q} className="group py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold">
                {f.q}
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl leading-none transition-transform group-open:rotate-45"
                  aria-hidden
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-[2rem] bg-mint px-6 py-12 text-mint-ink sm:px-12 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-black leading-tight tracking-[-0.03em] sm:text-4xl">Your first {min} starts with one survey.</h2>
            <p className="mt-2 text-lg text-mint-ink/75">Sign up takes about a minute.</p>
          </div>
          <Button asChild size="xl">
            <Link href={session ? "/earn" : "/signup"}>{session ? "Open dashboard" : "Create free account"}</Link>
          </Button>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-border px-4 py-8 text-sm text-slate-500 sm:flex-row sm:justify-between sm:px-6">
        <p>
          © {new Date().getFullYear()} {APP_NAME}. Rewards come from third-party partners. What&apos;s available depends on
          your country.
        </p>
        <p className="flex items-center gap-1.5">
          <Eye className="size-4" aria-hidden /> One account per person
        </p>
      </footer>
    </div>
  );
}
