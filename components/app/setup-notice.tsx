import { Wrench } from "lucide-react";

/** Shown instead of data when Supabase env vars are missing. */
export function SetupNotice() {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-dashed border-slate-300 bg-card p-6 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <Wrench className="size-4" aria-hidden /> Supabase isn&apos;t connected yet
      </p>
      <p className="mt-2 text-muted-foreground">
        Copy <code className="rounded bg-muted px-1">.env.example</code> to{" "}
        <code className="rounded bg-muted px-1">.env.local</code>, fill in{" "}
        <code className="rounded bg-muted px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-muted px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, run the migration in{" "}
        <code className="rounded bg-muted px-1">supabase/migrations/001_init.sql</code>, then restart the dev server.
      </p>
    </div>
  );
}
