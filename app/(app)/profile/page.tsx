import type { Metadata } from "next";
import { headers } from "next/headers";
import { Ban, Check, LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { CopyButton } from "@/components/app/form-bits";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAppSettings, requireSession } from "@/lib/auth";
import { formatDate, formatPoints } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile" };

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}

export default async function ProfilePage() {
  const [{ profile, supabase, user }, settings] = await Promise.all([requireSession(), getAppSettings()]);

  const [{ data: referralCount }, { data: bonusRows }] = await Promise.all([
    supabase.rpc("my_referral_count"),
    supabase
      .from("point_transactions")
      .select("points, status")
      .eq("user_id", user.id)
      .eq("type", "referral_bonus")
      .neq("status", "reversed"),
  ]);
  const referralEarned = (bonusRows ?? []).reduce((sum, r) => sum + Number(r.points), 0);
  const link = `${await siteUrl()}/signup?ref=${profile.referral_code}`;

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" />

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="divide-y divide-border text-sm">
            {[
              ["Email", profile.email],
              ["Member since", formatDate(profile.created_at)],
              ["Daily streak", `${profile.daily_streak} day${profile.daily_streak === 1 ? "" : "s"}`],
              ["Account ID", profile.id],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-wrap justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className={k === "Account ID" ? "break-all font-mono text-xs" : "font-medium"}>{v}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-2 py-2.5 last:pb-0">
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                {profile.is_flagged ? <Badge variant="pending">Under review</Badge> : <Badge variant="money">Good standing</Badge>}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Invite friends, get {settings.referralBonusPercent}% of what they earn</CardTitle>
          <CardDescription>
            Your bonus comes from us, not out of their points. They keep everything they earn.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              readOnly
              value={link}
              aria-label="Your referral link"
              className="h-12 flex-1 truncate rounded-full border border-border bg-raised px-5 font-mono text-sm"
            />
            <CopyButton value={link} label="Copy link" />
          </div>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="rounded-2xl bg-raised px-4 py-3">
              <p className="text-xs text-muted-foreground">Your code</p>
              <p className="mt-0.5 font-mono font-semibold">{profile.referral_code}</p>
            </div>
            <div className="rounded-2xl bg-raised px-4 py-3">
              <p className="text-xs text-muted-foreground">Friends joined</p>
              <p className="num mt-0.5 font-semibold">{Number(referralCount ?? 0)}</p>
            </div>
            <div className="rounded-2xl bg-raised px-4 py-3">
              <p className="text-xs text-muted-foreground">Bonus earned</p>
              <p className="num mt-0.5 font-semibold text-money-strong">{formatPoints(referralEarned)} pts</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>House rules</CardTitle>
          <CardDescription>
            Partners pay for real people paying attention. Break these and they take the points back.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 text-sm sm:grid-cols-2">
          <ul className="space-y-2.5">
            {[
              "One account per person",
              "Your real country and details",
              "Read the questions and answer honestly",
              "Do offers exactly as written, e.g. reach the level it asks for",
            ].map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-money" aria-hidden /> {t}
              </li>
            ))}
          </ul>
          <ul className="space-y-2.5">
            {[
              "VPNs, proxies, emulators or bots",
              "Rushing surveys or picking the same answer every time",
              "Referring yourself or selling accounts",
              "Doing the same offer twice on a new account",
            ].map((t) => (
              <li key={t} className="flex gap-2 text-muted-foreground">
                <Ban className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden /> {t}
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground sm:col-span-2">
            If a partner cancels a task, you&apos;ll see it in Activity. A few cancellations happen to everyone. A lot of
            them and we&apos;ll look at the account before paying out.
          </p>
        </CardContent>
      </Card>

      <form action={signOut} className="md:hidden">
        <Button variant="outline" className="w-full">
          <LogOut aria-hidden /> Sign out
        </Button>
      </form>
    </div>
  );
}
