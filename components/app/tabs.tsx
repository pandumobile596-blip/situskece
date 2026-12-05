import Link from "next/link";
import { cn } from "@/lib/utils";

/** Segmented control made of links, so each tab has its own URL and works without JS. */
export function Tabs({ items }: { items: { href: string; label: string; active: boolean; count?: number }[] }) {
  return (
    <nav
      className="grid gap-1 rounded-full bg-card p-1"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          scroll={false}
          aria-current={t.active ? "page" : undefined}
          className={cn(
            "flex items-center justify-center gap-1.5 truncate rounded-full px-3 py-2.5 text-[15px] font-semibold text-muted-foreground transition-colors hover:text-foreground",
            t.active && "bg-accent text-accent-ink hover:text-accent-ink",
          )}
        >
          {t.label}
          {typeof t.count === "number" && t.count > 0 && (
            <span className={cn("num text-xs", t.active ? "opacity-60" : "opacity-70")}>{t.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
