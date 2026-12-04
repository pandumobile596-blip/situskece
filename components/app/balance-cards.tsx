import Link from "next/link";
import { ArrowUpRight, Clock3, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatEta, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

export function BalanceCards({
  available,
  pending,
  pointsPerUsd,
  holdHours,
  nextReleaseAt,
}: {
  available: number;
  pending: number;
  pointsPerUsd: number;
  holdHours: number;
  nextReleaseAt: string | null;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <Wallet className="size-4 text-money" aria-hidden />
            Available to cash out
          </p>
          <Link href="/cashout" className="inline-flex items-center gap-0.5 text-xs font-medium text-money-strong hover:underline">
            Cash out <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
        <p className="num mt-3 text-4xl font-semibold tracking-tight text-money-strong">
          {formatUsd(pointsToUsd(available, pointsPerUsd))}
        </p>
        <p className="num mt-1 text-sm text-muted-foreground">{formatPoints(available)} points</p>
      </Card>

      <Card className="p-5">
        <p className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Clock3 className="size-4 text-pending" aria-hidden />
          Pending
        </p>
        <p className="num mt-3 text-4xl font-semibold tracking-tight text-slate-900">
          {formatUsd(pointsToUsd(pending, pointsPerUsd))}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="num">{formatPoints(pending)} points</span>
          {pending > 0 && nextReleaseAt ? (
            <> · Verifying — next batch clears {formatEta(nextReleaseAt)}</>
          ) : (
            <> · New rewards verify for ~{holdHours}h</>
          )}
        </p>
      </Card>
    </div>
  );
}
