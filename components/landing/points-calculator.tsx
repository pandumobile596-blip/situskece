"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

/** "You earn X points → you get $Y" with the fee and timing spelled out. */
export function PointsCalculator({ pointsPerUsd, minPoints }: { pointsPerUsd: number; minPoints: number }) {
  const [raw, setRaw] = useState(String(minPoints * 2));
  const points = Math.min(Number.parseInt(raw, 10) || 0, 10_000_000);
  const usd = pointsToUsd(points, pointsPerUsd);
  const enough = points >= minPoints;

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.25)] sm:p-7">
      <label htmlFor="calc-points" className="text-sm font-medium text-slate-600">
        You earn
      </label>
      <div className="mt-2 flex items-center rounded-2xl border-2 border-slate-200 focus-within:border-slate-900">
        <input
          id="calc-points"
          inputMode="numeric"
          value={raw}
          onChange={(e) => setRaw(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))}
          className="num min-w-0 flex-1 bg-transparent px-4 py-3 text-3xl font-bold tracking-tight outline-none"
        />
        <span className="pr-4 text-base font-semibold text-slate-500">points</span>
      </div>

      <p className="mt-5 text-sm font-medium text-slate-600">You get on PayPal</p>
      <div className="mt-2 flex items-center justify-between rounded-2xl bg-mint-soft px-4 py-3">
        <span className="num text-3xl font-bold tracking-tight text-mint-ink">{formatUsd(usd)}</span>
        <span className="text-base font-semibold text-mint-ink/70">USD</span>
      </div>

      <dl className="mt-5 space-y-2.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-600">Our fee</dt>
          <dd className="num font-semibold">$0.00</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600">Rate</dt>
          <dd className="num font-semibold">{formatPoints(pointsPerUsd)} points = $1.00</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-600">Arrives</dt>
          <dd className="font-semibold">Within 24 to 72 hours</dd>
        </div>
      </dl>

      {!enough && points > 0 && (
        <p className="num mt-4 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-600">
          The minimum is {formatPoints(minPoints)} points ({formatUsd(pointsToUsd(minPoints, pointsPerUsd))}). You&apos;d
          need {formatPoints(minPoints - points)} more.
        </p>
      )}

      <Button asChild variant="money" size="xl" className="mt-6 w-full">
        <Link href="/signup">Start earning points</Link>
      </Button>
    </div>
  );
}
