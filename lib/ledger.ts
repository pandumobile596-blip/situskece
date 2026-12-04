import type { PointTransaction, TransactionType } from "@/lib/types";

const PROVIDER_NAMES: Record<string, string> = {
  cpx: "CPX Research",
  bitlabs: "BitLabs",
  generic: "Partner offer",
  referral: "Referral",
  paypal: "PayPal",
};

export function providerName(id: string) {
  return PROVIDER_NAMES[id] ?? id;
}

export const TX_LABELS: Record<TransactionType, string> = {
  earn_pending: "Earned · verifying",
  earn_available: "Earned",
  release_pending: "Verified",
  reversal: "Reversed by partner",
  withdraw_lock: "Cashout requested",
  withdraw_refund: "Cashout refunded",
  referral_bonus: "Referral bonus",
};

/** One plain-English line explaining what happened to the points. */
export function explainTransaction(tx: PointTransaction) {
  const p = providerName(tx.provider);
  switch (tx.type) {
    case "earn_pending":
      if (tx.status === "reversed") return `${p} reported this task as reversed, so the points were removed.`;
      if (tx.status === "completed") return `Completed on ${p}. Held for verification, now moved to Available.`;
      return `Completed on ${p}. Held while the partner confirms it — this protects against reversals.`;
    case "earn_available":
      return tx.status === "reversed"
        ? `${p} reversed this task after it was credited.`
        : `Completed on ${p}. Small rewards go straight to Available.`;
    case "release_pending":
      return "Verification finished. Points moved from Pending to Available.";
    case "reversal":
      return (tx.metadata?.shortfall as number) > 0
        ? "The partner charged this task back. Part of it had already been cashed out, so the account is under review."
        : "The partner charged this task back (e.g. duplicate account, VPN, or failed quality check).";
    case "withdraw_lock":
      return "Points locked for a PayPal cashout. They're refunded if the cashout is rejected.";
    case "withdraw_refund":
      return tx.metadata?.reason
        ? `Cashout was not sent: ${String(tx.metadata.reason)}. Points returned to Available.`
        : "Cashout was not sent. Points returned to Available.";
    case "referral_bonus":
      return "A friend you invited completed a task. Held for verification like any other reward.";
  }
}
