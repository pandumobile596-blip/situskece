import Link from "next/link";
import { LogOut, ShieldAlert } from "lucide-react";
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

  return (
    <div className="app-dark min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:h-[72px] md:px-6">
          <div className="flex items-center gap-6">
            <Logo href="/earn" />
            <TopNav isAdmin={isAdmin} />
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link href="/admin" className="rounded-full border border-border px-3 py-1 text-xs font-semibold md:hidden">
                Admin
              </Link>
            )}
            <Link
              href="/cashout"
              className="num flex items-center gap-2 rounded-full border border-money/40 bg-money-soft px-4 py-1.5 font-bold text-money transition-colors hover:bg-money/20"
              title="Ready to cash out"
            >
              {available}
            </Link>
            <form action={signOut} className="hidden md:block">
              <button
                className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-raised hover:text-foreground"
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
        <div className="border-b border-pending/30 bg-pending-soft text-sm text-pending">
          <p className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2.5 md:px-6">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            We&apos;re taking a closer look at your account. You can keep earning. New points stay pending until
            we&apos;re done, usually within a few days.
          </p>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 md:px-6 md:pb-16 md:pt-10">{children}</main>

      <BottomNav />
    </div>
  );
}
