"use client";

import { useState } from "react";
import { formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

/** Plain converter: type points, see dollars. */
export function PointsCalculator({ pointsPerUsd, minPoints }: { pointsPerUsd: number; minPoints: number }) {
  const [raw, setRaw] = useState(String(minPoints));
  const points = Number.parseInt(raw, 10) || 0;
  const short = points > 0 && points < minPoints;

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="grid grid-cols-2 divide-x divide-border">
        <label className="block p-4">
          <span className="text-sm text-slate-500">Points</span>
          <input
            inputMode="numeric"
            value={raw}
            onChange={(e) => setRaw(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))}
            className="num mt-1 block w-full bg-transparent text-2xl font-semibold outline-none"
            aria-label="Points"
          />
        </label>
        <div className="p-4">
          <span className="text-sm text-slate-500">PayPal</span>
          <p className="num mt-1 text-2xl font-semibold text-brand">{formatUsd(pointsToUsd(points, pointsPerUsd))}</p>
        </div>
      </div>
      <p className="num border-t border-border px-4 py-3 text-sm text-slate-600">
        {short
          ? `Below the ${formatPoints(minPoints)}-point minimum. ${formatPoints(minPoints - points)} more to go.`
          : "No fee from us. Sent within 24 to 72 hours."}
      </p>
    </div>
  );
}
