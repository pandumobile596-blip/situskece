import Link from "next/link";
import { ArrowRight, Clock3, Flame } from "lucide-react";
import { formatEta, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

/**
 * Answers the three questions people actually have, in this order:
 * how much do I have, how much is still coming, how far am I from cashing out.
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
    <section aria-label="Your balance" className="grid gap-3 lg:grid-cols-[1.1fr_1fr]">
      {/* Money */}
      <div className="rounded-3xl bg-card p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="font-semibold text-muted-foreground">Ready to cash out</p>
          {streak > 1 && (
            <span className="num flex items-center gap-1 rounded-full bg-pending-soft px-2.5 py-1 text-xs font-bold text-pending">
              <Flame className="size-3.5" aria-hidden /> {streak}-day streak
            </span>
          )}
        </div>
        <p className="num heading mt-1 text-5xl text-money sm:text-6xl">{usd(available)}</p>
        <p className="num mt-1 text-sm text-muted-foreground">{formatPoints(available)} points</p>

        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-raised px-4 py-3">
          <Clock3 className="size-5 shrink-0 text-pending" aria-hidden />
          <p className="num text-sm">
            <span className="font-bold text-pending">{usd(pending)}</span>{" "}
            <span className="text-muted-foreground">
              on the way
              {pending > 0 && nextReleaseAt ? `, ready ${formatEta(nextReleaseAt)}` : ` · new points wait ~${holdHours}h`}
            </span>
          </p>
        </div>
      </div>

      {/* Goal */}
      <div className="flex flex-col justify-between gap-5 rounded-3xl bg-card p-5 sm:p-6">
        <div>
          <div className="num flex items-baseline justify-between gap-3">
            <p className="font-semibold">{reached ? "You can cash out now" : "Your next cashout"}</p>
            <p className="text-sm text-muted-foreground">
              <span className="font-bold text-foreground">{usd(Math.min(available, minPoints))}</span> / {usd(minPoints)}
            </p>
          </div>
          <div
            className="mt-3 h-3.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={Math.round(pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress to cashout minimum"
          >
            <div
              className="h-full rounded-full bg-lime transition-[width] duration-700"
              style={{ width: `${Math.max(pct, available > 0 ? 3 : 0)}%` }}
            />
          </div>
          <p className="num mt-2 text-sm text-muted-foreground">
            {reached
              ? "Sent to PayPal within 24 to 72 hours."
              : `${usd(minPoints - available)} to go. Pending points count once they're ready.`}
          </p>
        </div>
        <Link
          href="/cashout"
          className={
            reached
              ? "flex h-12 items-center justify-center gap-2 rounded-full bg-lime font-semibold text-lime-ink hover:bg-lime-hover"
              : "flex h-12 items-center justify-center gap-2 rounded-full border border-input font-semibold hover:bg-raised"
          }
        >
          {reached ? "Cash out to PayPal" : "How cashing out works"} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
