"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

/** Plain converter: type points, see dollars. */
export function PointsCalculator({ pointsPerUsd, minPoints }: { pointsPerUsd: number; minPoints: number }) {
  const [raw, setRaw] = useState(String(minPoints));
  const points = Number.parseInt(raw, 10) || 0;
  const short = points > 0 && points < minPoints;

  return (
    <div className="rounded-3xl bg-card p-2">
      <div className="flex items-center gap-2">
        <label className="block flex-1 rounded-2xl bg-muted px-4 py-3">
          <span className="text-sm text-muted-foreground">You have</span>
          <span className="flex items-baseline gap-1.5">
            <input
              inputMode="numeric"
              value={raw}
              onChange={(e) => setRaw(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))}
              className="num heading block w-full min-w-0 bg-transparent text-3xl outline-none"
              aria-label="Points"
            />
            <span className="text-sm font-semibold text-muted-foreground">pts</span>
          </span>
        </label>
        <ArrowRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <div className="flex-1 rounded-2xl bg-accent px-4 py-3 text-accent-ink">
          <span className="text-sm opacity-70">You get</span>
          <p className="num heading text-3xl">{formatUsd(pointsToUsd(points, pointsPerUsd))}</p>
        </div>
      </div>
      <p className="num px-3 pb-2 pt-3 text-sm text-muted-foreground">
        {short
          ? `Below the ${formatPoints(minPoints)}-point minimum. ${formatPoints(minPoints - points)} more to go.`
          : "No fee from us. Sent within 24 to 72 hours."}
      </p>
    </div>
  );
}
