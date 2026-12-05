import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock3, RotateCcw } from "lucide-react";
import { Tabs } from "@/components/app/tabs";
import { Button } from "@/components/ui/button";
import { getAppSettings, requireSession } from "@/lib/auth";
import { TX_LABELS, explainTransaction, providerName } from "@/lib/ledger";
import { cn, formatDateTime, formatEta, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";
import type { PointTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "My tasks" };

const PAGE_SIZE = 30;
const FILTERS = {
  all: { label: "All" },
  pending: { label: "On the way" },
  done: { label: "Done" },
} as const;
type Filter = keyof typeof FILTERS;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const filter: Filter = sp.filter === "pending" || sp.filter === "done" ? sp.filter : "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const [{ supabase, user, profile }, settings] = await Promise.all([requireSession(), getAppSettings()]);

  const from = (page - 1) * PAGE_SIZE;
  let q = supabase
    .from("point_transactions")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (filter === "pending") q = q.eq("status", "pending");
  if (filter === "done") q = q.neq("status", "pending");
  const { data, count } = await q.returns<PointTransaction[]>();

  const rows = data ?? [];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const usd = (p: number) => formatUsd(pointsToUsd(p, settings.pointsPerUsd));
  const href = (f: Filter, p = 1) => `/activity?${new URLSearchParams({ ...(f !== "all" && { filter: f }), ...(p > 1 && { page: String(p) }) })}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading text-3xl sm:text-4xl">My tasks</h1>
        <p className="mt-1 text-muted-foreground">
          Every point in and out. {profile.pending_points > 0 && `${usd(profile.pending_points)} is still on the way.`}
        </p>
      </div>

      <Tabs items={(Object.keys(FILTERS) as Filter[]).map((f) => ({ href: href(f), label: FILTERS[f].label, active: f === filter }))} />

      <section className="space-y-2.5" aria-label="Transactions">
        {rows.length === 0 ? (
          <div className="rounded-3xl border border-border p-8 text-center">
            <p className="heading text-xl">{filter === "pending" ? "Nothing on the way" : "Nothing here yet"}</p>
            <p className="mt-1 text-muted-foreground">
              <Link href="/earn" className="font-semibold text-foreground underline underline-offset-4">
                Pick a task
              </Link>{" "}
              and your points show up here within minutes.
            </p>
          </div>
        ) : (
          rows.map((tx) => {
            const positive = tx.points > 0;
            const reversed = tx.status === "reversed";
            return (
              <details
                key={tx.id}
                className="group rounded-2xl border border-border bg-card [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center gap-3 p-3.5">
                  <span
                    className={cn(
                      "num heading w-[84px] shrink-0 rounded-xl px-2 py-2 text-center",
                      positive && !reversed ? "bg-raised" : "bg-transparent text-muted-foreground",
                      reversed && "line-through",
                    )}
                  >
                    {positive ? "+" : "−"}
                    {usd(Math.abs(tx.points))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{TX_LABELS[tx.type]}</span>
                    <span className="num block truncate text-sm text-muted-foreground">
                      {providerName(tx.provider)} · {formatPoints(Math.abs(tx.points))} pts
                    </span>
                  </span>
                  <StatusChip tx={tx} />
                </summary>
                <div className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
                  <p className="leading-relaxed">{explainTransaction(tx)}</p>
                  <p className="mt-2 flex flex-wrap gap-x-3 text-xs">
                    <time dateTime={tx.created_at}>{formatDateTime(tx.created_at)}</time>
                    {tx.external_tx_id && <span className="font-mono">#{tx.external_tx_id.slice(0, 18)}</span>}
                  </p>
                </div>
              </details>
            );
          })
        )}
      </section>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <Button asChild variant="outline" size="sm" className={cn(page <= 1 && "pointer-events-none opacity-40")}>
            <Link href={href(filter, page - 1)} aria-disabled={page <= 1}>
              Newer
            </Link>
          </Button>
          <span className="num text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button asChild variant="outline" size="sm" className={cn(page >= totalPages && "pointer-events-none opacity-40")}>
            <Link href={href(filter, page + 1)} aria-disabled={page >= totalPages}>
              Older
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function StatusChip({ tx }: { tx: PointTransaction }) {
  const base = "num flex shrink-0 items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-semibold";
  if (tx.status === "pending")
    return (
      <span className={base}>
        <Clock3 className="size-3.5" aria-hidden /> {tx.release_at ? formatEta(tx.release_at).replace("in ~", "") : "Soon"}
      </span>
    );
  if (tx.status === "reversed")
    return (
      <span className={cn(base, "text-muted-foreground")}>
        <RotateCcw className="size-3.5" aria-hidden /> Cancelled
      </span>
    );
  return (
    <span className={cn(base, "border-transparent bg-accent text-accent-ink")}>
      <Check className="size-3.5" strokeWidth={3} aria-hidden /> Done
    </span>
  );
}
