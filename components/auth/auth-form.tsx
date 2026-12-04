"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Mail, KeyRound } from "lucide-react";
import { sendMagicLink, signInWithPassword, signUp } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "@/components/app/form-bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Mode = "password" | "magic";

export function AuthForm({
  variant,
  next,
  refCode,
  linkError,
  defaultEmail,
}: {
  variant: "login" | "signup";
  next?: string;
  refCode?: string;
  linkError?: boolean;
  defaultEmail?: string;
}) {
  const [mode, setMode] = useState<Mode>("password");
  const passwordAction = variant === "login" ? signInWithPassword : signUp;
  const [pwState, pwAction] = useActionState(passwordAction, null);
  const [mlState, mlAction] = useActionState(sendMagicLink, null);

  const state = mode === "password" ? pwState : mlState;
  const action = mode === "password" ? pwAction : mlAction;
  const sent = state?.ok;

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Sign-in method" className="grid grid-cols-2 rounded-full bg-muted p-1 text-sm">
        {(
          [
            ["password", variant === "login" ? "Password" : "Email & password", KeyRound],
            ["magic", "Email me a link", Mail],
          ] as const
        ).map(([m, label, Icon]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-full py-2 font-medium text-slate-500 transition-colors",
              mode === m && "bg-card text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.08)]",
            )}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      {linkError && !state && (
        <FormMessage state={{ ok: false, message: "That link has expired or was already used. Request a new one." }} />
      )}

      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next ?? ""} />
        {refCode && <input type="hidden" name="ref" value={refCode} />}

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            defaultValue={defaultEmail}
          />
        </div>

        {mode === "password" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              {variant === "login" && (
                <button type="button" onClick={() => setMode("magic")} className="text-xs text-muted-foreground hover:text-foreground">
                  Forgot it? Use a link
                </button>
              )}
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={variant === "login" ? "current-password" : "new-password"}
              minLength={variant === "signup" ? 8 : undefined}
              required
            />
            {variant === "signup" && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
          </div>
        )}

        {variant === "signup" && (
          <label className="flex items-start gap-2.5 text-sm text-slate-600">
            <input type="checkbox" name="terms" required className="mt-0.5 size-4 rounded border-slate-300 accent-slate-900" />
            <span>
              I&apos;m 18 or older and will use one account, no VPN, and honest answers.{" "}
              <Link href="/#how-it-works" className="underline underline-offset-2">
                How it works
              </Link>
            </span>
          </label>
        )}

        <FormMessage state={state} />

        <SubmitButton className="w-full" size="lg" disabled={sent && mode === "magic"} pendingText="One moment…">
          {mode === "magic" ? "Send sign-in link" : variant === "login" ? "Sign in" : "Create account"}
        </SubmitButton>
      </form>
    </div>
  );
}
