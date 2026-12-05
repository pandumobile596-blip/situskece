import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/app/page-header";
import { TxStatusBadge } from "@/components/app/status-badges";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireSession } from "@/lib/auth";
import { TX_LABELS, explainTransaction, providerName } from "@/lib/ledger";
import { cn, formatDateTime, formatEta, formatPoints } from "@/lib/utils";
import type { PointTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "History" };

const PAGE_SIZE = 30;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const { supabase, user } = await requireSession();

  const from = (page - 1) * PAGE_SIZE;
  const { data, count } = await supabase
    .from("point_transactions")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1)
    .returns<PointTransaction[]>();

  const rows = data ?? [];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div>
      <PageHeader
        title="History"
        description="Every point in and out, newest first. We never edit old lines. Fixes show up as new ones."
      />

      <Card className="divide-y divide-border overflow-hidden rounded-3xl border-0">
        {rows.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            Your ledger is empty.{" "}
            <Link href="/earn" className="font-medium text-foreground underline underline-offset-4">
              Find a task
            </Link>{" "}
            to get your first points.
          </div>
        ) : (
          rows.map((tx) => {
            const positive = tx.points > 0;
            return (
              <div key={tx.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-5 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {TX_LABELS[tx.type]}
                    <span className="font-normal text-muted-foreground"> · {providerName(tx.provider)}</span>
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{explainTransaction(tx)}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <TxStatusBadge status={tx.status} />
                    <time dateTime={tx.created_at}>{formatDateTime(tx.created_at)}</time>
                    {tx.status === "pending" && tx.release_at && <span>Clears {formatEta(tx.release_at)}</span>}
                    {tx.external_tx_id && (
                      <span className="font-mono" title="Partner transaction id">
                        #{tx.external_tx_id.slice(0, 18)}
                      </span>
                    )}
                  </div>
                </div>
                <p
                  className={cn(
                    "num text-right heading text-lg",
                    !positive && "text-muted-foreground",
                    positive && tx.status === "completed" && "text-money-strong",
                    positive && tx.status === "pending" && "text-muted-foreground",
                    tx.status === "reversed" && "text-muted-foreground line-through",
                  )}
                >
                  {positive ? "+" : "−"}
                  {formatPoints(Math.abs(tx.points))}
                  <span className="block text-xs font-normal text-muted-foreground no-underline">pts</span>
                </p>
              </div>
            );
          })
        )}
      </Card>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <Button asChild variant="outline" size="sm" className={cn(page <= 1 && "pointer-events-none opacity-40")}>
            <Link href={`/activity?page=${page - 1}`} aria-disabled={page <= 1}>
              Newer
            </Link>
          </Button>
          <span className="num text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            asChild
            variant="outline"
            size="sm"
            className={cn(page >= totalPages && "pointer-events-none opacity-40")}
          >
            <Link href={`/activity?page=${page + 1}`} aria-disabled={page >= totalPages}>
              Older
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
