import Link from "next/link";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { OfferArt, type ArtKind } from "@/components/app/offer-art";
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
    { title: "Pick a task", example: "Say, a 12-minute survey about groceries." },
    { title: "Finish it", example: "+120 points land in your balance as pending." },
    { title: `Wait ~${hold}h`, example: "The partner double-checks. Then the points are yours." },
    { title: "Cash out", example: `From ${minPts} points (${min}), straight to PayPal.` },
  ];

  const tasks: { kind: ArtKind; title: string; time: string; pay: string; note: string }[] = [
    { kind: "surveys", title: "Surveys", time: "5–20 min", pay: "50–300 pts", note: "Quickest start. Some end early if you're not who they're asking. Normal." },
    { kind: "games", title: "Games", time: "A few days", pay: "500–5,000 pts", note: "Reach a level, get paid. Pays the most, takes the longest." },
    { kind: "apps", title: "Apps & trials", time: "5–30 min", pay: "100–2,000 pts", note: "Sign up and use it once. Usually for new accounts only." },
  ];

  const faqs = [
    {
      q: "Why would anyone pay me for this?",
      a: "Game studios and research firms pay to find new players and hear opinions. Instead of spending it all on ads, they pay partners like CPX Research and BitLabs, who pay us when you finish a task. We keep a cut and pass the rest to you as points.",
    },
    {
      q: "How much can I make?",
      a: "Most people make a few dollars a week in spare time. Games pay more if you stick with them. Think pocket money, not a salary.",
    },
    {
      q: "Why do points wait before I can cash out?",
      a: `Partners sometimes cancel a task after reporting it, usually when a survey answer fails their quality check. Waiting about ${hold} hours means what you cash out is really yours.`,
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

  const cta = session ? { href: "/earn", label: "Open my tasks" } : { href: "/signup", label: "Sign up free" };

  return (
    <div className="min-h-dvh bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 text-[15px] font-medium md:flex">
            {[
              ["#how", "How it works"],
              ["#tasks", "Tasks"],
              ["#money", "Payouts"],
              ["#faq", "FAQ"],
            ].map(([href, label]) => (
              <a key={href} href={href} className="rounded-full px-3.5 py-2 hover:bg-muted">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1.5">
            {!session && (
              <Button asChild variant="ghost">
                <Link href="/login">Log in</Link>
              </Button>
            )}
            <Button asChild variant="default">
              <Link href={cta.href}>{session ? "My tasks" : "Sign up"}</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero: black block, poster headline, the real app on the right */}
      <section className="px-3 sm:px-4">
        <div className="mx-auto grid max-w-[88rem] gap-10 overflow-hidden rounded-[2rem] bg-[#0b0b0c] px-5 pb-10 pt-12 text-white sm:px-10 md:pt-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-6 lg:px-14 lg:pb-14">
          <div>
            <h1 className="display text-[clamp(3.4rem,10vw,7.5rem)]">
              Get paid
              <br />
              for surveys
              <br />& games
            </h1>
            <p className="mt-6 max-w-md text-lg font-medium leading-snug">
              Pick a task, finish it, collect points. {ppu} points = $1. Cash out to PayPal from {min}.
            </p>
            <div className="mt-7">
              {session ? (
                <Link
                  href="/earn"
                  className="inline-flex h-14 items-center gap-2 rounded-full bg-white px-8 text-base font-semibold text-[#0b0b0c] hover:opacity-90"
                >
                  Go to my tasks <ArrowRight className="size-5" aria-hidden />
                </Link>
              ) : (
                <HeroSignup />
              )}
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-semibold">
              {["Free to join", "No card needed", "18+ only"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="size-4" strokeWidth={3} aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>

          <AppPreview />
        </div>
      </section>

      <div className="mx-auto mt-4 max-w-[88rem] px-3 sm:px-4">
        <PayoutTicker />
      </div>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
        <h2 className="display text-5xl sm:text-6xl">How it works</h2>
        <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-3xl bg-card p-6">
              <span className="num heading flex size-11 items-center justify-center rounded-full bg-[#0b0b0c] text-lg text-white">
                {i + 1}
              </span>
              <p className="heading mt-6 text-2xl">{s.title}</p>
              <p className="mt-1.5 text-muted-foreground">{s.example}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Task types */}
      <section id="tasks" className="scroll-mt-20 bg-[#0b0b0c] text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="display text-5xl sm:text-6xl">Three ways to earn</h2>
            <p className="max-w-xs text-white/70">Every task shows the time and the reward before you start.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {tasks.map((t) => (
              <article key={t.kind} className="overflow-hidden rounded-3xl bg-[#18181b]">
                <OfferArt kind={t.kind} className="aspect-[16/10]" />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="heading text-2xl">{t.title}</h3>
                    <span className="num rounded-full bg-white px-3 py-1 text-sm font-bold text-[#0b0b0c]">{t.pay}</span>
                  </div>
                  <p className="num mt-1 flex items-center gap-1.5 text-sm text-white/60">
                    <Clock3 className="size-3.5" aria-hidden /> {t.time}
                  </p>
                  <p className="mt-3 text-white/80">{t.note}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Money */}
      <section id="money" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="display text-5xl sm:text-6xl">Getting your money</h2>
          <dl className="mt-8 divide-y divide-border rounded-3xl bg-card px-6 text-[15px]">
            {[
              ["Rate", `${ppu} points = $1.00`],
              ["Minimum", `${minPts} points (${min})`],
              ["Paid to", "PayPal"],
              ["Arrives in", "24–72 hours"],
              ["Our fee", "None"],
              ["Points expire?", "Never"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-3.5">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="num text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="lg:pt-24">
          <p className="mb-3 font-semibold">How much is that in dollars?</p>
          <PointsCalculator pointsPerUsd={settings.pointsPerUsd} minPoints={settings.minCashoutPoints} />
          <p className="mt-4 text-sm text-muted-foreground">
            A real person checks each cashout before it goes out. If we can&apos;t send it, the points come back and we
            tell you why.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-20 sm:px-6">
        <h2 className="display text-5xl sm:text-6xl">Questions</h2>
        <div className="mt-8 space-y-2">
          {faqs.map((f) => (
            <details key={f.q} className="group rounded-2xl bg-card px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-semibold">
                {f.q}
                <span
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-lg leading-none transition-transform group-open:rotate-45"
                  aria-hidden
                >
                  +
                </span>
              </summary>
              <p className="mt-2 leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing CTA + footer */}
      <footer className="px-3 pb-3 sm:px-4 sm:pb-4">
        <div className="mx-auto max-w-[88rem] rounded-[2rem] bg-[#0b0b0c] px-6 py-14 text-center text-white sm:px-10">
          <p className="display mx-auto max-w-3xl text-5xl sm:text-7xl">Your first $5 starts here</p>
          <p className="mx-auto mt-4 max-w-md text-white/75">Sign up takes about a minute. No card, no fee.</p>
          <Link
            href={cta.href}
            className="mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-white px-8 text-base font-semibold text-[#0b0b0c] hover:bg-white/90"
          >
            {cta.label} <ArrowRight className="size-5" aria-hidden />
          </Link>
          <div className="mt-14 flex flex-col gap-1 border-t border-white/15 pt-6 text-sm text-white/55 sm:flex-row sm:justify-between">
            <p>
              © {new Date().getFullYear()} {APP_NAME}. Rewards come from third-party partners.
            </p>
            <p>One account per person · 18+</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** A small, honest picture of the signed-in app: balance, goal, tasks. */
function AppPreview() {
  const cards: { kind: ArtKind; title: string; pay: string }[] = [
    { kind: "surveys", title: "Grocery survey", pay: "+120" },
    { kind: "games", title: "Tile Town, lvl 10", pay: "+900" },
    { kind: "apps", title: "Budget app trial", pay: "+450" },
  ];
  return (
    <figure className="relative mx-auto w-full max-w-[460px] lg:rotate-[2deg]">
      <div className="app-dark rounded-[1.75rem] p-4 shadow-2xl shadow-black/50 ring-1 ring-white/10 sm:p-5">
        <div className="flex items-center justify-between">
          <p className="heading text-lg">Earn</p>
          <span className="num rounded-full bg-money-soft px-3 py-1 text-sm font-bold text-money">$3.50</span>
        </div>
        <div className="mt-4 rounded-2xl bg-card p-4">
          <div className="num flex justify-between text-sm">
            <span className="font-semibold">Your first cashout</span>
            <span className="text-muted-foreground">
              <span className="font-semibold text-foreground">$3.50</span> / $5.00
            </span>
          </div>
          <div className="mt-2.5 h-2.5 rounded-full bg-muted">
            <div className="h-full w-[70%] rounded-full bg-accent" />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {cards.map((c) => (
            <div key={c.title} className="overflow-hidden rounded-2xl bg-card">
              <OfferArt kind={c.kind} className="aspect-square" compact />
              <div className="p-2.5">
                <p className="truncate text-xs font-semibold">{c.title}</p>
                <p className="num mt-1.5 inline-block rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">{c.pay}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs font-medium text-white/50">
        Example. Real tasks depend on your country and profile.
      </figcaption>
    </figure>
  );
}
