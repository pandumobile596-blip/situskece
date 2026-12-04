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
  earn_pending: "Task completed",
  earn_available: "Task completed",
  release_pending: "Points cleared",
  reversal: "Taken back by partner",
  withdraw_lock: "Cashout to PayPal",
  withdraw_refund: "Cashout returned",
  referral_bonus: "Friend bonus",
};

/** One plain-English line explaining what happened to the points. */
export function explainTransaction(tx: PointTransaction) {
  const p = providerName(tx.provider);
  switch (tx.type) {
    case "earn_pending":
      if (tx.status === "reversed") return `${p} cancelled this task later, so the points were removed.`;
      if (tx.status === "completed") return `From ${p}. The waiting period is over and the points are yours.`;
      return `From ${p}. These wait a couple of days in case the partner cancels the task. Then they're yours.`;
    case "earn_available":
      return tx.status === "reversed"
        ? `${p} cancelled this task after paying it.`
        : `From ${p}. Small rewards skip the wait.`;
    case "release_pending":
      return "Your pending points cleared. You can cash them out now.";
    case "reversal":
      return (tx.metadata?.shortfall as number) > 0
        ? "The partner cancelled a task you'd already cashed out. We're reviewing the account."
        : "The partner cancelled this task. Usually it's a failed quality check, a VPN, or a second account.";
    case "withdraw_lock":
      return "Set aside for your PayPal cashout. If we can't send it, you get the points back.";
    case "withdraw_refund":
      return tx.metadata?.reason
        ? `We couldn't send this cashout: ${String(tx.metadata.reason)} The points are back in your balance.`
        : "We couldn't send this cashout. The points are back in your balance.";
    case "referral_bonus":
      return "A friend you invited finished a task. Your bonus clears on the same schedule as theirs.";
  }
}
