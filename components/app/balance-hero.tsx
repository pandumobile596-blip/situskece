import Link from "next/link";
import { Clock3, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatEta, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

/** Dark balance card: what you have, what's coming, how far to cashout. */
export function BalanceHero({
  available,
  pending,
  minPoints,
  pointsPerUsd,
  holdHours,
  nextReleaseAt,
  streak,
}: {
  available: number;
  pending: number;
  minPoints: number;
  pointsPerUsd: number;
  holdHours: number;
  nextReleaseAt: string | null;
  streak: number;
}) {
  const usd = (p: number) => formatUsd(pointsToUsd(p, pointsPerUsd));
  const reached = available >= minPoints;
  const pct = Math.min(100, (available / minPoints) * 100);
  const withPendingPct = Math.min(100, ((available + pending) / minPoints) * 100);

  return (
    <section aria-label="Your balance" className="rounded-[1.75rem] bg-primary p-5 text-white sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-400">Available to cash out</p>
          <p className="num mt-1 text-5xl font-black tracking-[-0.03em] sm:text-6xl">{usd(available)}</p>
          <p className="num mt-1 text-sm text-slate-400">{formatPoints(available)} points</p>
        </div>
        <div
          className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold"
          title="Days in a row you've opened the app"
        >
          <Flame className={cn("size-4", streak > 0 ? "text-orange-400" : "text-slate-500")} aria-hidden />
          <span className="num">{streak}</span>
          <span className="font-normal text-slate-400">day streak</span>
        </div>
      </div>

      {/* Progress to cashout */}
      <div className="mt-6">
        <div className="relative h-3 overflow-hidden rounded-full bg-white/12">
          <div className="absolute inset-y-0 left-0 rounded-full bg-white/20" style={{ width: `${withPendingPct}%` }} />
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-mint transition-[width] duration-700"
            style={{ width: `${pct}%` }}
            role="progressbar"
            aria-valuenow={Math.round(pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress to cashout"
          />
        </div>
        <div className="num mt-2 flex justify-between text-sm">
          <span className="text-slate-300">
            {reached ? "You can cash out now" : `${usd(minPoints - available)} to go`}
          </span>
          <span className="text-slate-400">{usd(minPoints)} minimum</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm text-slate-300">
          <Clock3 className="size-4 text-amber-300" aria-hidden />
          {pending > 0 ? (
            <span>
              <span className="num font-semibold text-white">{usd(pending)}</span> pending
              {nextReleaseAt ? `, next part frees up ${formatEta(nextReleaseAt)}` : ""}
            </span>
          ) : (
            <span>New points are held for ~{holdHours}h before you can cash out.</span>
          )}
        </p>
        <Button asChild variant={reached ? "money" : "secondary"} className={cn(!reached && "bg-white/10 text-white hover:bg-white/15")}>
          <Link href="/cashout">{reached ? "Cash out to PayPal" : "Cashout details"}</Link>
        </Button>
      </div>
    </section>
  );
}
