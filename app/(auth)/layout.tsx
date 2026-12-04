import { Logo } from "@/components/brand/logo";
import { SetupNotice } from "@/components/app/setup-notice";
import { isSupabaseConfigured } from "@/lib/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <Logo />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:pt-12">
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
  );
}
