"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { REF_COOKIE, UTM_COOKIE, isSupabaseConfigured } from "@/lib/config";
import { safeNextPath } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Referral + UTM metadata picked up by the handle_new_user() trigger. */
async function attributionMetadata(formRef?: string) {
  const jar = await cookies();
  const meta: Record<string, string> = {};
  const ref = (formRef || jar.get(REF_COOKIE)?.value || "").trim().toUpperCase();
  if (/^[A-Z0-9]{4,16}$/.test(ref)) meta.ref = ref;
  try {
    const utm = JSON.parse(jar.get(UTM_COOKIE)?.value ?? "{}") as Record<string, string>;
    for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
      if (typeof utm[k] === "string") meta[k] = utm[k].slice(0, 100);
    }
  } catch {
    // ignore malformed cookie
  }
  return meta;
}

function notConfigured(): ActionState {
  return { ok: false, message: "Supabase isn't configured yet. See the README to connect it." };
}

export async function signInWithPassword(_: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return notConfigured();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!EMAIL_RE.test(email) || !password) return { ok: false, message: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: "That email and password don't match. Try again or use a sign-in link." };

  redirect(safeNextPath(String(formData.get("next") ?? "")));
}

export async function sendMagicLink(_: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return notConfigured();
  const email = String(formData.get("email") ?? "").trim();
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter a valid email address." };
  const next = safeNextPath(String(formData.get("next") ?? ""));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
      shouldCreateUser: true,
      data: await attributionMetadata(String(formData.get("ref") ?? "")),
    },
  });
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: `Link sent to ${email}. Open it on this device. It works for 1 hour.` };
}

export async function signUp(_: ActionState, formData: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return notConfigured();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!EMAIL_RE.test(email)) return { ok: false, message: "Enter a valid email address." };
  if (password.length < 8) return { ok: false, message: "Use at least 8 characters for your password." };
  if (formData.get("terms") !== "on") return { ok: false, message: "Please confirm you're 18+ and agree to the fair-use rules." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/earn`,
      data: await attributionMetadata(String(formData.get("ref") ?? "")),
    },
  });
  if (error) return { ok: false, message: error.message };

  // Email confirmation disabled → we already have a session.
  if (data.session) redirect("/earn");
  return { ok: true, message: `Almost there. Confirm your email from the link we sent to ${email}.` };
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
