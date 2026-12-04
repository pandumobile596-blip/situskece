import { BadgeCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";
import { cn, formatUsd, timeAgo } from "@/lib/utils";
import type { RecentPayout } from "@/lib/types";

async function getRecentPayouts(): Promise<RecentPayout[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase.rpc("recent_payouts", { p_limit: 12 });
    return (data as RecentPayout[] | null) ?? [];
  } catch {
    return [];
  }
}

/** Subtle bar of real, paid withdrawals. Emails are masked by the database. */
export async function PayoutTicker({ className }: { className?: string }) {
  const payouts = await getRecentPayouts();

  return (
    <div className={cn("flex h-10 items-center overflow-hidden border-y border-border bg-card text-sm", className)}>
      <div className="flex h-full shrink-0 items-center gap-1.5 border-r border-border bg-card px-3 text-xs font-medium text-money-strong sm:px-4">
        <BadgeCheck className="size-4" aria-hidden />
        <span className="hidden sm:inline">Verified payouts</span>
        <span className="sm:hidden">Paid</span>
      </div>

      {payouts.length === 0 ? (
        <p className="truncate px-4 text-muted-foreground">
          Paid cashouts appear here once each PayPal batch goes out.
        </p>
      ) : (
        <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]">
          <ul className="flex w-max animate-ticker hover:[animation-play-state:paused]" aria-label="Recent payouts">
            {[...payouts, ...payouts].map((p, i) => (
              <li
                key={i}
                aria-hidden={i >= payouts.length}
                className="flex items-center gap-1.5 whitespace-nowrap px-5 text-slate-600"
              >
                <span className="font-medium text-foreground">{p.masked_email}</span>
                cashed out
                <span className="num font-semibold text-money-strong">{formatUsd(p.amount_usd)}</span>
                via PayPal
                <span className="text-slate-400">· {timeAgo(p.paid_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
