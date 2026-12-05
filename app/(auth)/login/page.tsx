import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <h1 className="heading text-4xl">Welcome back</h1>
      <p className="mt-2 text-muted-foreground">Log in to see your points and pick up a task.</p>
      <Card className="mt-6 rounded-3xl">
        <CardContent className="p-6">
          <AuthForm variant="login" next={sp.next} linkError={sp.error === "link"} />
        </CardContent>
      </Card>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-foreground underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </>
  );
}
