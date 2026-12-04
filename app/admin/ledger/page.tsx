import { CheckCircle2, XCircle } from "lucide-react";
import { releaseMatured, releaseTransaction, reverseTransaction } from "@/app/actions/admin";
import { SubmitButton } from "@/components/app/form-bits";
import { TxStatusBadge } from "@/components/app/status-badges";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { TX_LABELS, providerName } from "@/lib/ledger";
import { formatDateTime, formatEta, formatPoints, timeAgo } from "@/lib/utils";
import type { PointTransaction, PostbackLog } from "@/lib/types";

export const dynamic = "force-dynamic";

type TxWithEmail = PointTransaction & { profiles: { email: string } | null };

export default async function AdminLedgerPage() {
  const { supabase } = await requireAdmin();
  const nowIso = new Date().toISOString();

  const [{ data: holds }, { count: maturedCount }, { data: recentTx }, { data: logs }] = await Promise.all([
    supabase
      .from("point_transactions")
      .select("*, profiles!point_transactions_user_id_fkey(email)")
      .eq("status", "pending")
      .order("release_at")
      .limit(50)
      .returns<TxWithEmail[]>(),
    supabase
      .from("point_transactions")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .lte("release_at", nowIso),
    supabase
      .from("point_transactions")
      .select("*, profiles!point_transactions_user_id_fkey(email)")
      .order("created_at", { ascending: false })
      .limit(40)
      .returns<TxWithEmail[]>(),
    supabase.from("postback_logs").select("*").order("created_at", { ascending: false }).limit(50).returns<PostbackLog[]>(),
  ]);

  return (
    <div className="space-y-10">
      {/* Holds */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Pending holds</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Users settle their own matured holds when they open the app. Use bulk release to settle everyone else.
              Flagged accounts are skipped and need a manual release.
            </p>
          </div>
          <form action={releaseMatured}>
            <SubmitButton variant="default" size="sm" disabled={!maturedCount}>
              Release {maturedCount ?? 0} matured
            </SubmitButton>
          </form>
        </div>
        <Card className="mt-3 overflow-hidden">
          {(holds ?? []).length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">No points on hold.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Points</TableHead>
                  <TableHead>Releases</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(holds ?? []).map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-sm">{t.profiles?.email ?? t.user_id.slice(0, 8)}</TableCell>
                    <TableCell className="text-sm">
                      {providerName(t.provider)}
                      <div className="font-mono text-xs text-muted-foreground">{t.external_tx_id}</div>
                    </TableCell>
                    <TableCell className="num text-right font-medium">{formatPoints(t.points)}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {t.release_at ? formatEta(t.release_at) : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <form action={releaseTransaction}>
                          <input type="hidden" name="id" value={t.id} />
                          <SubmitButton variant="outline" size="sm">
                            Release now
                          </SubmitButton>
                        </form>
                        <form action={reverseTransaction}>
                          <input type="hidden" name="id" value={t.id} />
                          <SubmitButton variant="destructive" size="sm">
                            Reverse
                          </SubmitButton>
                        </form>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {/* Postback logs */}
      <section>
        <h2 className="text-lg font-semibold tracking-tight">Postback log</h2>
        <p className="mt-1 text-sm text-muted-foreground">Every callback attempt, including rejected ones. Signatures are not stored.</p>
        <Card className="mt-3 overflow-hidden">
          {(logs ?? []).length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">
              No postbacks yet. Try <code className="rounded bg-muted px-1">npm run postback:test -- --user &lt;uuid&gt;</code>.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Tx id</TableHead>
                  <TableHead>Signature</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Payload</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(logs ?? []).map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-nowrap text-xs text-slate-600" title={formatDateTime(l.created_at)}>
                      {timeAgo(l.created_at)}
                      <div className="font-mono text-muted-foreground">{l.ip ?? ""}</div>
                    </TableCell>
                    <TableCell className="text-sm">{providerName(l.provider)}</TableCell>
                    <TableCell className="max-w-[160px] break-all font-mono text-xs">{l.external_tx_id ?? "—"}</TableCell>
                    <TableCell>
                      {l.signature_valid ? (
                        <CheckCircle2 className="size-4 text-money" aria-label="Valid" />
                      ) : (
                        <XCircle className="size-4 text-destructive" aria-label="Invalid" />
                      )}
                    </TableCell>
                    <TableCell className="max-w-[240px] text-xs">
                      <Badge variant={l.processed ? "money" : l.signature_valid ? "neutral" : "danger"}>
                        {l.processed ? "Applied" : "Not applied"}
                      </Badge>
                      <p className="mt-1 text-slate-600">{l.message}</p>
                    </TableCell>
                    <TableCell>
                      <details className="text-xs">
                        <summary className="cursor-pointer text-slate-600">View</summary>
                        <pre className="mt-1 max-w-[280px] overflow-x-auto rounded bg-muted p-2 font-mono text-[11px]">
                          {JSON.stringify(l.raw_payload, null, 2)}
                        </pre>
                      </details>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {/* Ledger */}
      <section>
        <h2 className="text-lg font-semibold tracking-tight">Latest ledger entries</h2>
        <Card className="mt-3 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Points</TableHead>
                <TableHead className="text-right">Gross USD</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(recentTx ?? []).map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap text-xs text-slate-600">{formatDateTime(t.created_at)}</TableCell>
                  <TableCell className="text-sm">{t.profiles?.email ?? t.user_id.slice(0, 8)}</TableCell>
                  <TableCell className="text-sm">
                    {TX_LABELS[t.type]}
                    <div className="text-xs text-muted-foreground">{providerName(t.provider)}</div>
                  </TableCell>
                  <TableCell className={`num text-right font-medium ${t.points < 0 ? "text-slate-500" : "text-money-strong"}`}>
                    {t.points > 0 ? "+" : "−"}
                    {formatPoints(Math.abs(t.points))}
                  </TableCell>
                  <TableCell className="num text-right text-sm text-slate-600">
                    {t.gross_payout_usd ? `$${Number(t.gross_payout_usd).toFixed(4)}` : "—"}
                  </TableCell>
                  <TableCell>
                    <TxStatusBadge status={t.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>
    </div>
  );
}
