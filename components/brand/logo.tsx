import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

/** A coin with a "p" punched through it. Follows the text colour, so it works on black and white. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8", className)}>
      <circle cx="16" cy="16" r="16" fill="currentColor" />
      <path
        d="M12 24.5V11.5h5a4.5 4.5 0 0 1 0 9h-5"
        fill="none"
        className="stroke-background"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="heading text-xl">{APP_NAME.toLowerCase()}</span>
    </Link>
  );
}
