"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleDollarSign, ListChecks, Shield, Sparkles, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/earn", label: "Earn", icon: Sparkles },
  { href: "/cashout", label: "Cashout", icon: CircleDollarSign },
  { href: "/activity", label: "Activity", icon: ListChecks },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

export function SideNav({ isAdmin }: { isAdmin: boolean }) {
  const isActive = useIsActive();
  const items = isAdmin ? [...ITEMS, { href: "/admin", label: "Admin", icon: Shield }] : ITEMS;
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-full px-4 py-2.5 text-[15px] font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-foreground",
            isActive(href) && "bg-primary text-white hover:bg-primary hover:text-white",
          )}
        >
          <Icon className="size-[18px]" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav() {
  const isActive = useIsActive();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 text-[11px] font-semibold text-slate-500",
                  active && "text-foreground",
                )}
              >
                <span className={cn("rounded-full px-5 py-1 transition-colors", active && "bg-mint text-mint-ink")}>
                  <Icon className="size-5" aria-hidden strokeWidth={active ? 2.25 : 1.75} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
