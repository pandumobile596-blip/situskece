"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gift, History, Shield, UserRound, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/earn", label: "Earn", icon: Gift },
  { href: "/cashout", label: "Cash out", icon: Wallet },
  { href: "/activity", label: "History", icon: History },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function useIsActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop: tabs in the top bar. */
export function TopNav({ isAdmin }: { isAdmin: boolean }) {
  const isActive = useIsActive();
  const items = isAdmin ? [...ITEMS, { href: "/admin", label: "Admin", icon: Shield }] : ITEMS;
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold text-muted-foreground transition-colors hover:text-foreground",
              active && "bg-raised text-foreground",
            )}
          >
            <Icon className={cn("size-[18px]", active && "text-money")} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mobile: four big targets at the bottom. */
export function BottomNav() {
  const isActive = useIsActive();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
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
                  "flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-muted-foreground",
                  active && "text-foreground",
                )}
              >
                <span className={cn("rounded-full px-4 py-1 transition-colors", active && "bg-lime text-lime-ink")}>
                  <Icon className="size-5" aria-hidden strokeWidth={active ? 2.4 : 2} />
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
