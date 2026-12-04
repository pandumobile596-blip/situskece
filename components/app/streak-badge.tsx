import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

/** Seven dots for the week; filled = days in the current streak. */
export function StreakBadge({ streak, className }: { streak: number; className?: string }) {
  const filled = Math.min(streak, 7);
  return (
    <div
      className={cn("inline-flex items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-2.5 pr-3.5", className)}
      title={`${streak}-day streak. Visit once a day to keep it going.`}
    >
      <Flame className={cn("size-4", streak > 0 ? "text-orange-500" : "text-slate-300")} aria-hidden />
      <span className="num text-sm font-semibold">{streak}</span>
      <span className="text-sm text-muted-foreground">day{streak === 1 ? "" : "s"}</span>
      <span className="ml-0.5 flex gap-1" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className={cn("size-1.5 rounded-full", i < filled ? "bg-orange-400" : "bg-slate-200")} />
        ))}
      </span>
    </div>
  );
}
