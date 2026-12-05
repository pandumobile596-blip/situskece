import Link from "next/link";
import { Flame, LogOut, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BottomNav, TopNav } from "@/components/app/nav";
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
      <div className="app-dark min-h-dvh p-6">
        <SetupNotice />
      </div>
    );
  }

  const [{ profile }, settings] = await Promise.all([requireSession(), getAppSettings()]);
  const available = formatUsd(pointsToUsd(profile.available_points, settings.pointsPerUsd));
  const isAdmin = profile.role === "admin";
  const initial = (profile.email[0] ?? "?").toUpperCase();

  const balancePill = (
    <Link
      href="/cashout"
      className="num flex h-11 items-center rounded-full border-2 border-foreground/80 px-5 text-lg font-bold transition-colors hover:bg-raised"
      title="Ready to cash out"
    >
      {available}
    </Link>
  );
  const avatar = (
    <Link
      href="/profile"
      className="heading flex size-11 items-center justify-center rounded-full bg-raised text-lg ring-1 ring-border hover:ring-foreground/40"
      aria-label="Your profile"
      title="Profile"
    >
      {initial}
    </Link>
  );

  return (
    <div className="app-dark min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        {/* Mobile: you, your money, your streak. Same three things, always in the same place. */}
        <div className="grid h-[68px] grid-cols-[1fr_auto_1fr] items-center px-4 md:hidden">
          {avatar}
          {balancePill}
          <Link
            href="/rewards"
            className="num flex items-center gap-1 justify-self-end rounded-full bg-raised px-3 py-2 text-sm font-bold"
            aria-label={`${profile.daily_streak}-day streak`}
            title="Daily streak"
          >
            <Flame className="size-4" aria-hidden /> {profile.daily_streak}
          </Link>
        </div>

        {/* Desktop */}
        <div className="mx-auto hidden h-[72px] max-w-6xl items-center justify-between gap-4 px-6 md:flex">
          <div className="flex items-center gap-6">
            <Logo href="/earn" />
            <TopNav isAdmin={isAdmin} />
          </div>
          <div className="flex items-center gap-2">
            {balancePill}
            {avatar}
            <form action={signOut}>
              <button
                className="flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-raised hover:text-foreground"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="size-[18px]" aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </header>

      {profile.is_flagged && (
        <div className="border-b border-border bg-raised text-sm">
          <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2.5 md:px-6">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            We&apos;re taking a closer look at your account. You can keep earning. New points stay pending until
            we&apos;re done, usually within a few days.
          </p>
        </div>
      )}

      {isAdmin && (
        <Link href="/admin" className="block border-b border-border py-2 text-center text-xs font-semibold md:hidden">
          Open admin
        </Link>
      )}

      <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-5 md:px-6 md:pb-16 md:pt-10">{children}</main>

      <BottomNav />
    </div>
  );
}
