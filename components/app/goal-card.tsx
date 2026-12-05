import Link from "next/link";
import { ChevronRight, Clock3, Wallet } from "lucide-react";
import { formatEta, formatUsd, pointsToUsd } from "@/lib/utils";

/**
 * The one number that matters on the Earn screen: how far you are from the next cashout.
 * Pending money sits right under it, so "where are my points?" is answered in the same place.
 */
export function GoalCard({
  available,
  pending,
  minPoints,
  pointsPerUsd,
  holdHours,
  nextReleaseAt,
  first,
}: {
  available: number;
  pending: number;
  minPoints: number;
  pointsPerUsd: number;
  holdHours: number;
  nextReleaseAt: string | null;
  /** True until the user has cashed out once. */
  first: boolean;
}) {
  const usd = (p: number) => formatUsd(pointsToUsd(p, pointsPerUsd));
  const reached = available >= minPoints;
  const pct = Math.min(100, (available / minPoints) * 100);

  return (
    <Link href="/cashout" className="block rounded-3xl border border-border bg-card p-5 transition-colors hover:border-foreground/30">
      <div className="num flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-base font-bold sm:text-lg">
          <Wallet className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          {reached ? "Ready to cash out" : first ? "Your first cashout" : "Next cashout"}
        </p>
        <p className="shrink-0 whitespace-nowrap text-base sm:text-lg">
          <span className="font-bold">{usd(Math.min(available, minPoints))}</span>
          <span className="text-muted-foreground"> / {usd(minPoints)}</span>
        </p>
      </div>
      <div
        className="mt-4 h-3 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progress to cashout minimum"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-700"
          style={{ width: `${Math.max(pct, available > 0 ? 3 : 0)}%` }}
        />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-sm">
        <p className="num flex items-center gap-1.5 text-muted-foreground">
          <Clock3 className="size-4 shrink-0" aria-hidden />
          {pending > 0 ? (
            <span>
              <span className="font-semibold text-foreground">{usd(pending)}</span> on the way
              {nextReleaseAt ? `, ready ${formatEta(nextReleaseAt)}` : ""}
            </span>
          ) : (
            <span>New points are ready ~{holdHours}h after a task</span>
          )}
        </p>
        <span className="flex shrink-0 items-center font-semibold">
          {reached ? "Cash out" : `${usd(minPoints - available)} to go`}
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </div>
    </Link>
  );
}
