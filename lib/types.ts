export type Role = "user" | "admin";

export interface Profile {
  id: string;
  email: string;
  role: Role;
  available_points: number;
  pending_points: number;
  daily_streak: number;
  last_active_date: string | null;
  referral_code: string;
  referred_by: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  is_flagged: boolean;
  flag_reason: string | null;
  created_at: string;
}

export type TransactionType =
  | "earn_pending"
  | "earn_available"
  | "release_pending"
  | "reversal"
  | "withdraw_lock"
  | "withdraw_refund"
  | "referral_bonus";

export type TransactionStatus = "completed" | "reversed" | "pending";

export interface PointTransaction {
  id: string;
  user_id: string;
  provider: string;
  external_tx_id: string | null;
  type: TransactionType;
  points: number;
  gross_payout_usd: string | null;
  status: TransactionStatus;
  release_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type WithdrawalStatus = "pending" | "paid" | "rejected";

export interface Withdrawal {
  id: string;
  user_id: string;
  paypal_email: string;
  points: number;
  amount_usd: string;
  status: WithdrawalStatus;
  admin_note: string | null;
  processed_by: string | null;
  created_at: string;
  processed_at: string | null;
}

export interface PostbackLog {
  id: string;
  provider: string;
  external_tx_id: string | null;
  raw_payload: Record<string, unknown>;
  signature_valid: boolean;
  processed: boolean;
  message: string;
  ip: string | null;
  created_at: string;
}

export interface RecentPayout {
  masked_email: string;
  amount_usd: string;
  paid_at: string;
}

/** Shape returned by server actions used with useActionState. */
export type ActionState = { ok: boolean; message: string } | null;
