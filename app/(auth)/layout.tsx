import Link from "next/link";
import { Check } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SetupNotice } from "@/components/app/setup-notice";
import { isSupabaseConfigured } from "@/lib/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      {/* Left: what you get, in one glance (desktop only) */}
      <aside className="m-3 hidden flex-col justify-between rounded-[2rem] bg-[#0b0b0c] p-10 text-white lg:flex">
        <Logo />
        <div>
          <p className="display text-[clamp(3.5rem,6vw,6rem)]">
            Tasks in,
            <br />
            cash out
          </p>
          <ul className="mt-8 space-y-2 text-lg font-semibold">
            {["100 points = $1", "PayPal from $5", "No fee, no card"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="size-5" strokeWidth={3} aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>
        <Link href="/" className="text-sm font-semibold underline underline-offset-4">
          Back to home
        </Link>
      </aside>

      <div className="flex flex-col">
        <header className="flex h-16 items-center px-5 lg:hidden">
          <Logo />
        </header>
        <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:pt-12 lg:items-center lg:pt-0">
          <div className="w-full max-w-sm">
            {!isSupabaseConfigured() && (
              <div className="mb-6">
                <SetupNotice />
              </div>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
