"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, X } from "lucide-react";

/** Full-screen sheet on mobile, large centred panel on desktop. Esc closes. */
export function WallSheet({
  title,
  closeHref,
  externalUrl,
  children,
}: {
  title: string;
  closeHref: string;
  externalUrl?: string | null;
  children: React.ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && router.push(closeHref, { scroll: false });
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [router, closeHref]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 md:items-center md:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <Link href={closeHref} scroll={false} className="absolute inset-0" aria-label="Close" tabIndex={-1} />
      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-card md:h-[90vh] md:max-w-5xl md:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <p className="font-bold">{title}</p>
          <div className="flex items-center gap-1">
            {externalUrl && (
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 sm:inline-flex"
              >
                New tab <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
            <Link
              href={closeHref}
              scroll={false}
              className="flex size-9 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200"
              aria-label="Close"
            >
              <X className="size-5" aria-hidden />
            </Link>
          </div>
        </div>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
