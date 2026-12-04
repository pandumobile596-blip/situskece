import Link from "next/link";
import { LogOut, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BottomNav, SideNav } from "@/components/app/nav";
import { SetupNotice } from "@/components/app/setup-notice";
import { signOut } from "@/app/actions/auth";
import { getAppSettings, requireSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/config";
import { formatUsd, pointsToUsd } from "@/lib/utils";

// Balances are per-user and live; never prerender.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="p-6">
        <SetupNotice />
      </div>
    );
  }

  const [{ profile }, settings] = await Promise.all([requireSession(), getAppSettings()]);
  const available = formatUsd(pointsToUsd(profile.available_points, settings.pointsPerUsd));

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[240px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-card px-3 py-5 md:flex">
        <div className="px-3">
          <Logo href="/earn" />
        </div>
        <Link
          href="/cashout"
          className="mx-1 mt-6 flex items-center justify-between rounded-lg bg-brand-soft px-4 py-3 transition-colors hover:bg-emerald-100"
        >
          <span className="text-sm font-medium text-brand-ink/80">Balance</span>
          <span className="num text-lg font-semibold text-brand-ink">{available}</span>
        </Link>
        <div className="mt-5 flex-1">
          <SideNav isAdmin={profile.role === "admin"} />
        </div>
        <div className="border-t border-border px-2 pt-4">
          <p className="truncate text-xs text-muted-foreground" title={profile.email}>
            {profile.email}
          </p>
          <form action={signOut}>
            <button className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-foreground">
              <LogOut className="size-4" aria-hidden /> Log out
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur md:hidden">
          <Logo href="/earn" />
          <div className="flex items-center gap-2">
            {profile.role === "admin" && (
              <Link href="/admin" className="rounded-full border border-border px-2.5 py-1 text-xs font-medium">
                Admin
              </Link>
            )}
            <Link href="/cashout" className="num rounded-lg bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-ink">
              {available}
            </Link>
          </div>
        </header>

        {profile.is_flagged && (
          <div className="flex items-start gap-2 border-b border-amber-200 bg-pending-soft px-4 py-2.5 text-sm text-pending md:px-8">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            We&apos;re taking a closer look at your account. You can keep earning. New points stay pending until
            we&apos;re done, usually within a few days.
          </div>
        )}

        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-10">{children}</main>
      </div>

      <BottomNav />
    </div>
  );
}
