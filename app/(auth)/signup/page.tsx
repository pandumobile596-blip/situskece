import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Gift } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent } from "@/components/ui/card";
import { REF_COOKIE } from "@/lib/config";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const jar = await cookies();
  // ?ref= in this URL wins; otherwise fall back to the first-touch cookie set by the proxy.
  const ref = (sp.ref ?? jar.get(REF_COOKIE)?.value ?? "").toUpperCase();
  const validRef = /^[A-Z0-9]{4,16}$/.test(ref) ? ref : undefined;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">Free, and takes under a minute. Cash out to PayPal from $5.</p>

      {validRef && (
        <p className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-money-soft px-3 py-2 text-sm text-money-strong">
          <Gift className="size-4" aria-hidden /> Invited with code <span className="font-mono font-semibold">{validRef}</span>
        </p>
      )}

      <Card className="mt-6">
        <CardContent>
          <AuthForm variant="signup" refCode={validRef} next="/earn" />
        </CardContent>
      </Card>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </>
  );
}
