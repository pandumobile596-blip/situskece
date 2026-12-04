import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS, type AppSettings, isSupabaseConfigured } from "@/lib/config";
import type { Profile } from "@/lib/types";

/** The signed-in user + profile, or null. Cached per request. */
export const getSession = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Settle matured holds and count today's visit before reading balances.
  // Both are idempotent SECURITY DEFINER RPCs scoped to auth.uid().
  await Promise.all([supabase.rpc("release_my_matured_points"), supabase.rpc("touch_daily_streak")]);

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  if (!profile) return null;
  return { user, profile, supabase };
});

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Server-side admin gate. The database re-checks inside every admin RPC. */
export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.profile.role !== "admin") notFound();
  return session;
}

export const getAppSettings = cache(async (): Promise<AppSettings> => {
  if (!isSupabaseConfigured()) return { ...DEFAULT_SETTINGS };
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_settings")
    .select("points_per_usd, min_cashout_points, pending_hold_hours, referral_bonus_percent")
    .maybeSingle();
  if (!data) return { ...DEFAULT_SETTINGS };
  return {
    pointsPerUsd: Number(data.points_per_usd),
    minCashoutPoints: Number(data.min_cashout_points),
    pendingHoldHours: Number(data.pending_hold_hours),
    referralBonusPercent: Number(data.referral_bonus_percent),
  };
});
