import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

export function CashoutGoal({
  available,
  pending,
  minPoints,
  pointsPerUsd,
}: {
  available: number;
  pending: number;
  minPoints: number;
  pointsPerUsd: number;
}) {
  const reached = available >= minPoints;
  const pct = (Math.min(available, minPoints) / minPoints) * 100;
  // Pending shown as a lighter ghost segment so users see what's coming.
  const pendingPct = (Math.min(available + pending, minPoints) / minPoints) * 100;
  const remaining = Math.max(minPoints - available, 0);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-slate-600">Cashout goal</p>
        <p className="num text-sm">
          <span className="font-semibold text-foreground">{formatUsd(pointsToUsd(Math.min(available, minPoints), pointsPerUsd))}</span>
          <span className="text-muted-foreground"> / {formatUsd(pointsToUsd(minPoints, pointsPerUsd))} to PayPal cashout</span>
        </p>
      </div>

      <div className="relative mt-3">
        <Progress value={pendingPct} barClassName="bg-amber-200" label="Including pending" className="absolute inset-0" />
        <Progress value={pct} className="relative bg-transparent" label="Cashout goal progress" />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {reached ? (
          <>
            <p className="text-sm text-money-strong">You&apos;ve reached the minimum. Nice work.</p>
            <Button asChild variant="money" size="sm">
              <Link href="/cashout">Cash out to PayPal</Link>
            </Button>
          </>
        ) : (
          <p className="num text-sm text-muted-foreground">
            {formatPoints(remaining)} more points to go
            {pending > 0 && <> · {formatPoints(Math.min(pending, remaining))} on the way from Pending</>}
          </p>
        )}
      </div>
    </div>
  );
}
