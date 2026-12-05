import type { Metadata } from "next";
import Link from "next/link";
import { Ban, Check, ChevronRight, LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAppSettings, requireSession } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const [{ profile }, settings] = await Promise.all([requireSession(), getAppSettings()]);

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" />

      <Card className="rounded-3xl border-0">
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

      <Link
        href="/rewards"
        className="flex items-center justify-between gap-3 rounded-3xl bg-accent p-5 text-accent-ink"
      >
        <span>
          <span className="heading block text-xl">Invite friends, get {settings.referralBonusPercent}%</span>
          <span className="text-sm opacity-70">Your code {profile.referral_code}</span>
        </span>
        <ChevronRight className="size-5" aria-hidden />
      </Link>

      <Card className="rounded-3xl border-0">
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
            If a partner cancels a task, you&apos;ll see it in My tasks. A few cancellations happen to everyone. A lot of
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
