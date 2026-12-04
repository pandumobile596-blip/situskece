import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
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
  const minPts = formatPoints(settings.minCashoutPoints);
  const ppu = formatPoints(settings.pointsPerUsd);
  const hold = settings.pendingHoldHours;

  const steps = [
    { title: "Pick a task", example: "A 12-minute survey about groceries" },
    { title: "Finish it", example: "+120 points show up as pending" },
    { title: `Wait about ${hold}h`, example: "The partner confirms it. Points become available." },
    { title: "Cash out", example: `From ${minPts} points (${min}) to PayPal` },
  ];

  const tasks = [
    { type: "Surveys", time: "5 to 20 min", pay: "50 to 300 pts", note: "Some stop early if you don't fit who they're asking. That's normal." },
    { type: "Games", time: "A few days", pay: "500 to 5,000 pts", note: "You get paid for reaching a level. Pays the most, takes the longest." },
    { type: "Apps & trials", time: "5 to 30 min", pay: "100 to 2,000 pts", note: "Sign up and use it once. Usually only counts for new accounts." },
  ];

  const faqs = [
    {
      q: "Why would a company pay me to do this?",
      a: "Game studios and research firms pay a lot to find new players and get opinions. Instead of spending all of it on ads, they pay partners like CPX Research and BitLabs, who pay us when you finish a task. We keep a cut and give you the rest as points.",
    },
    {
      q: "How much can I make?",
      a: "Most people make a few dollars a week in their spare time. Games pay more if you stick with them. It's pocket money, not a salary.",
    },
    {
      q: "Why do points wait before I can cash out?",
      a: `Partners sometimes cancel a task after reporting it, usually when a survey answer fails their quality check. Waiting about ${hold} hours means the points you cash out are really yours.`,
    },
    {
      q: "A survey kicked me out after two minutes. Why?",
      a: "Surveys look for specific people. If you're not in the group they need, it ends early. It happens to everyone and doesn't hurt your account.",
    },
    {
      q: "What gets an account banned?",
      a: "More than one account, VPNs, bots, and random answers. Partners catch these and take the points back.",
    },
  ];

  return (
    <div className="min-h-dvh bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#tasks" className="hover:text-foreground">Tasks</a>
            <a href="#payouts" className="hover:text-foreground">Payouts</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            {session ? (
              <Button asChild variant="money">
                <Link href="/earn">Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost">
                  <Link href="/login">Log in</Link>
                </Button>
                <Button asChild variant="money">
                  <Link href="/signup">Sign up</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1fr_440px] lg:items-center">
        <div>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-balance sm:text-5xl">
            Get paid for surveys and games.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-600">
            Pick a task, finish it, get points. {ppu} points = $1. Cash out to PayPal from {min}.
          </p>
          <div className="mt-8">
            {session ? (
              <Button asChild variant="money" size="xl">
                <Link href="/earn">
                  Go to your tasks <ArrowRight />
                </Link>
              </Button>
            ) : (
              <HeroSignup />
            )}
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
            {["Free to join", "No card needed", "18+ only"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="size-4 text-brand" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Looks like the product, because it is the product */}
        <figure>
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="text-sm font-semibold">Tasks for you</p>
              <p className="num text-sm text-slate-500">
                Balance <span className="font-semibold text-foreground">$3.50</span>
              </p>
            </div>
            <ul className="divide-y divide-border text-sm">
              {[
                { t: "Grocery shopping survey", type: "Survey", m: "12 min", p: 120 },
                { t: "Reach level 10 in Tile Town", type: "Game", m: "2 to 3 days", p: 900 },
                { t: "Try a budgeting app for 7 days", type: "App", m: "5 min to sign up", p: 450 },
                { t: "Quick poll", type: "Survey", m: "2 min", p: 20 },
              ].map((r) => (
                <li key={r.t} className="flex items-center gap-3 px-4 py-3">
                  <span className="w-14 shrink-0 text-xs text-slate-500">{r.type}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{r.t}</p>
                    <p className="text-xs text-slate-500">{r.m}</p>
                  </div>
                  <span className="num shrink-0 font-semibold text-brand">+{r.p}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-border px-4 py-3">
              <div className="h-1.5 rounded-full bg-slate-100">
                <div className="h-full w-[70%] rounded-full bg-brand" />
              </div>
              <p className="num mt-2 text-xs text-slate-500">$1.50 more until you can cash out</p>
            </div>
          </div>
          <figcaption className="mt-2 text-xs text-slate-400">Example. Real tasks depend on your country and profile.</figcaption>
        </figure>
      </section>

      <PayoutTicker />

      {/* How it works: one flow, real numbers */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-4 md:gap-0">
          {steps.map((s, i) => (
            <li key={s.title} className="relative flex gap-4 md:block md:pr-6">
              <div className="flex shrink-0 items-center md:mb-4">
                <span className="num flex size-8 items-center justify-center rounded-full border-2 border-brand bg-card text-sm font-semibold text-brand">
                  {i + 1}
                </span>
                {i < steps.length - 1 && <span className="ml-2 hidden h-0.5 flex-1 bg-brand-line md:block" aria-hidden />}
              </div>
              <div>
                <p className="font-semibold">{s.title}</p>
                <p className="mt-1 text-sm text-slate-600">{s.example}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Task types as a table */}
      <section id="tasks" className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">What kind of tasks?</h2>
          <p className="mt-2 text-slate-600">Every task shows the time and the reward before you start.</p>

          <div className="mt-8 overflow-hidden rounded-xl border border-border">
            <div className="hidden grid-cols-[160px_140px_160px_1fr] bg-slate-50 px-5 py-3 text-xs font-medium uppercase tracking-wide text-slate-500 md:grid">
              <span>Type</span>
              <span>Takes</span>
              <span>Usually pays</span>
              <span>Good to know</span>
            </div>
            <ul className="divide-y divide-border">
              {tasks.map((t) => (
                <li key={t.type} className="grid gap-1 px-5 py-4 md:grid-cols-[160px_140px_160px_1fr] md:items-center md:gap-0">
                  <span className="font-semibold">{t.type}</span>
                  <span className="num text-sm text-slate-600">
                    <span className="text-slate-400 md:hidden">Takes </span>
                    {t.time}
                  </span>
                  <span className="num text-sm font-semibold text-brand">
                    <span className="font-normal text-slate-400 md:hidden">Pays </span>
                    {t.pay}
                  </span>
                  <span className="text-sm text-slate-600">{t.note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Payouts */}
      <section id="payouts" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Getting your money</h2>
          <dl className="mt-6 divide-y divide-border border-y border-border text-[15px]">
            {[
              ["Rate", `${ppu} points = $1.00, always`],
              ["Minimum", `${minPts} points (${min})`],
              ["Method", "PayPal"],
              ["Speed", "24 to 72 hours"],
              ["Fee", "None from us"],
              ["Points expire?", "No"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3">
                <dt className="text-slate-600">{k}</dt>
                <dd className="num text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="lg:pt-14">
          <p className="mb-3 text-sm font-medium text-slate-600">Try it: how much is it in dollars?</p>
          <PointsCalculator pointsPerUsd={settings.pointsPerUsd} minPoints={settings.minCashoutPoints} />
          <p className="mt-4 text-sm text-slate-500">
            A real person checks each cashout before it goes out. If we can&apos;t send it, you get your points back and we
            tell you why.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-border bg-card">
        <div className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Questions</h2>
          <div className="mt-6 divide-y divide-border border-y border-border">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-medium">
                  {f.q}
                  <span className="text-xl leading-none text-slate-400 group-open:hidden" aria-hidden>
                    +
                  </span>
                  <span className="hidden text-xl leading-none text-slate-400 group-open:inline" aria-hidden>
                    −
                  </span>
                </summary>
                <p className="mt-2 leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA + footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <p className="text-lg font-semibold">Sign up takes about a minute.</p>
          <Button asChild variant="money" size="lg">
            <Link href={session ? "/earn" : "/signup"}>{session ? "Open dashboard" : "Create free account"}</Link>
          </Button>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col gap-1 border-t border-border px-4 py-6 text-sm text-slate-500 sm:flex-row sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} {APP_NAME}. Rewards come from third-party partners.
          </p>
          <p>One account per person · 18+</p>
        </div>
      </footer>
    </div>
  );
}
