"use client";

import { useActionState, useState } from "react";
import { requestCashout } from "@/app/actions/cashout";
import { FormMessage, SubmitButton } from "@/components/app/form-bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";

export function CashoutForm({
  available,
  minPoints,
  pointsPerUsd,
  defaultEmail,
  hasPending,
  initialPoints,
}: {
  available: number;
  minPoints: number;
  pointsPerUsd: number;
  defaultEmail: string;
  hasPending: boolean;
  /** Pre-filled amount, e.g. from a tapped PayPal card. */
  initialPoints?: number;
}) {
  const [state, action] = useActionState(requestCashout, null);
  const [points, setPoints] = useState(String(initialPoints ?? (available >= minPoints ? available : minPoints)));
  const n = Number.parseInt(points, 10) || 0;
  const canCashOut = available >= minPoints && !hasPending;
  const tooLow = n > 0 && n < minPoints;
  const tooHigh = n > available;

  return (
    <form action={action} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="paypal_email">PayPal email</Label>
        <Input
          id="paypal_email"
          name="paypal_email"
          type="email"
          autoComplete="email"
          required
          defaultValue={defaultEmail}
          disabled={!canCashOut}
        />
        <p className="text-xs text-muted-foreground">Check it twice. Once PayPal sends the money, we can&apos;t get it back.</p>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="points">Points to cash out</Label>
          <button
            type="button"
            className="text-xs font-semibold underline-offset-2 hover:underline disabled:opacity-50"
            onClick={() => setPoints(String(available))}
            disabled={!canCashOut}
          >
            Use all ({formatPoints(available)})
          </button>
        </div>
        <div className="relative">
          <Input
            id="points"
            name="points"
            inputMode="numeric"
            pattern="[0-9]*"
            className="num heading h-14 pr-28 text-2xl"
            value={points}
            onChange={(e) => setPoints(e.target.value.replace(/[^0-9]/g, ""))}
            disabled={!canCashOut}
            aria-describedby="points-help"
          />
          <span className="num pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-money">
            = {formatUsd(pointsToUsd(n, pointsPerUsd))}
          </span>
        </div>
        <p id="points-help" className={tooLow || tooHigh ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
          {tooHigh
            ? `You have ${formatPoints(available)} points available.`
            : `Minimum ${formatPoints(minPoints)} points (${formatUsd(pointsToUsd(minPoints, pointsPerUsd))}).`}
        </p>
      </div>

      <FormMessage state={state} />

      <SubmitButton
        variant="money"
        size="xl"
        className="w-full"
        disabled={!canCashOut || tooLow || tooHigh || n === 0 || state?.ok === true}
        pendingText="Locking points…"
      >
        Cash out {formatUsd(pointsToUsd(n, pointsPerUsd))} to PayPal
      </SubmitButton>
    </form>
  );
}
