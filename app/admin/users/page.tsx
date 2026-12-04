import { Search } from "lucide-react";
import { setUserFlag } from "@/app/actions/admin";
import { SubmitButton } from "@/components/app/form-bits";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAppSettings, requireAdmin } from "@/lib/auth";
import { formatDate, formatPoints, formatUsd, pointsToUsd } from "@/lib/utils";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const [{ supabase }, settings] = await Promise.all([requireAdmin(), getAppSettings()]);

  let query = supabase.from("profiles").select("*").order("available_points", { ascending: false }).limit(100);
  if (q) query = query.or(`email.ilike.%${q.replace(/[%,()]/g, "")}%,referral_code.eq.${q.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`);
  const { data: users } = await query.returns<Profile[]>();

  return (
    <div className="space-y-4">
      <form className="flex max-w-md gap-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input name="q" defaultValue={q} placeholder="Search email or referral code" className="h-10 pl-9" />
        </div>
      </form>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead className="text-right">Available</TableHead>
              <TableHead className="text-right">Pending</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(users ?? []).map((u) => (
              <TableRow key={u.id}>
                <TableCell>
                  <p className="font-medium">{u.email}</p>
                  <p className="text-xs text-muted-foreground">
                    Joined {formatDate(u.created_at)} · <span className="font-mono">{u.referral_code}</span>
                    {u.role === "admin" && " · admin"}
                  </p>
                </TableCell>
                <TableCell className="num text-right">
                  <div className="font-medium text-money-strong">{formatPoints(u.available_points)}</div>
                  <div className="text-xs text-muted-foreground">{formatUsd(pointsToUsd(u.available_points, settings.pointsPerUsd))}</div>
                </TableCell>
                <TableCell className="num text-right">{formatPoints(u.pending_points)}</TableCell>
                <TableCell className="text-xs text-slate-600">
                  {u.utm_source ?? "direct"}
                  {u.referred_by && <div>referred</div>}
                </TableCell>
                <TableCell>
                  {u.is_flagged ? (
                    <Badge variant="danger" title={u.flag_reason ?? undefined}>
                      Flagged
                    </Badge>
                  ) : (
                    <Badge variant="neutral">OK</Badge>
                  )}
                  {u.flag_reason && <p className="mt-1 max-w-[220px] text-xs text-muted-foreground">{u.flag_reason}</p>}
                </TableCell>
                <TableCell>
                  <form action={setUserFlag} className="flex justify-end gap-2">
                    <input type="hidden" name="id" value={u.id} />
                    <input type="hidden" name="flagged" value={u.is_flagged ? "false" : "true"} />
                    {!u.is_flagged && (
                      <Input name="reason" placeholder="Reason" className="h-8 w-32 text-xs" aria-label="Flag reason" />
                    )}
                    <SubmitButton variant={u.is_flagged ? "outline" : "destructive"} size="sm">
                      {u.is_flagged ? "Clear flag" : "Flag"}
                    </SubmitButton>
                  </form>
                </TableCell>
              </TableRow>
            ))}
            {(users ?? []).length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                  No users match.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
