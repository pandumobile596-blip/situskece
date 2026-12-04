import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatEta, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

/**
 * Balance panel: two numbers with labels that explain themselves,
 * and one bar answering "can I cash out yet?".
 */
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

  return (
    <section aria-label="Your balance" className="rounded-xl border border-border bg-card">
      <div className="grid grid-cols-2 divide-x divide-border">
        <div className="p-4 sm:p-5">
          <p className="text-sm text-slate-600">Ready to cash out</p>
          <p className="num mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{usd(available)}</p>
          <p className="num mt-0.5 text-sm text-slate-500">{formatPoints(available)} points</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-sm text-slate-600">Pending</p>
          <p className="num mt-1 text-2xl font-semibold tracking-tight text-slate-500 sm:text-3xl">{usd(pending)}</p>
          <p className="mt-0.5 text-sm text-slate-500">
            {pending > 0 && nextReleaseAt
              ? `Ready ${formatEta(nextReleaseAt)}`
              : `New points wait ~${holdHours}h, then move left`}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-border p-5 sm:flex-row sm:items-center">
        <div className="flex-1">
          <div className="num flex justify-between text-sm">
            <span className="font-medium">
              {reached ? "You can cash out" : `${usd(minPoints - available)} more to cash out`}
            </span>
            <span className="text-slate-500">
              {usd(Math.min(available, minPoints))} / {usd(minPoints)}
            </span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={Math.round(pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress to cashout minimum"
          >
            <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <Button asChild variant={reached ? "money" : "outline"} className="sm:w-40">
          <Link href="/cashout">{reached ? "Cash out" : "How cashout works"}</Link>
        </Button>
      </div>

      {streak > 1 && (
        <p className="num border-t border-border px-5 py-2.5 text-sm text-slate-600">
          You&apos;ve been here {streak} days in a row.
        </p>
      )}
    </section>
  );
}
