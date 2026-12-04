import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { SetupNotice } from "@/components/app/setup-notice";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/config";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="p-6">
        <SetupNotice />
      </div>
    );
  }
  const { profile } = await requireAdmin();

  return (
    <div className="min-h-dvh">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo href="/admin" />
            <Badge variant="ink">Admin</Badge>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-muted-foreground sm:inline">{profile.email}</span>
            <Link href="/earn" className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-foreground">
              <ArrowLeft className="size-4" aria-hidden /> App
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <AdminTabs />
        <div className="pt-6">{children}</div>
      </div>
    </div>
  );
}
