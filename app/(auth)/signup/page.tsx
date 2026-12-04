import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Gift } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent } from "@/components/ui/card";
import { REF_COOKIE } from "@/lib/config";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const jar = await cookies();
  // ?ref= in this URL wins; otherwise fall back to the first-touch cookie set by the proxy.
  const ref = (sp.ref ?? jar.get(REF_COOKIE)?.value ?? "").toUpperCase();
  const validRef = /^[A-Z0-9]{4,16}$/.test(ref) ? ref : undefined;
  const email = sp.email && sp.email.length <= 254 ? sp.email : undefined;

  return (
    <>
      <h1 className="text-3xl font-black tracking-[-0.03em]">Create your account</h1>
      <p className="mt-2 text-slate-600">Free. Takes about a minute. Cash out to PayPal from $5.</p>

      {validRef && (
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-mint-soft px-4 py-2.5 text-sm font-medium text-mint-ink">
          <Gift className="size-4" aria-hidden /> A friend invited you. Code <span className="font-mono font-bold">{validRef}</span>
        </p>
      )}

      <Card className="mt-6 rounded-3xl">
        <CardContent className="p-6">
          <AuthForm variant="signup" refCode={validRef} next="/earn" defaultEmail={email} />
        </CardContent>
      </Card>
      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </>
  );
}
