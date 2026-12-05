/**
 * Display configuration.
 *
 * The authoritative values live in the `app_settings` table and are enforced by
 * the database functions. These env-driven constants mirror them for UI copy
 * and are overridden by `getAppSettings()` wherever a page can read the DB.
 */
function intEnv(value: string | undefined, fallback: number) {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Pennyhour";

export const DEFAULT_SETTINGS = {
  pointsPerUsd: intEnv(process.env.NEXT_PUBLIC_POINTS_PER_USD, 100),
  minCashoutPoints: intEnv(process.env.NEXT_PUBLIC_MIN_CASHOUT_POINTS, 500),
  pendingHoldHours: intEnv(process.env.NEXT_PUBLIC_PENDING_HOLD_HOURS, 48),
  referralBonusPercent: 10,
} as const;

export type AppSettings = {
  pointsPerUsd: number;
  minCashoutPoints: number;
  pendingHoldHours: number;
  referralBonusPercent: number;
};

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export const PROTECTED_PREFIXES = ["/earn", "/cashout", "/activity", "/rewards", "/profile", "/admin"];
export const AUTH_PAGES = ["/login", "/signup"];

/** First-touch attribution cookies set by the proxy. */
export const REF_COOKIE = "ph_ref";
export const UTM_COOKIE = "ph_utm";
export const ATTRIBUTION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
