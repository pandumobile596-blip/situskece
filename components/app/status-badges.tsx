import { CheckCircle2, Clock3, RotateCcw, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TransactionStatus, WithdrawalStatus } from "@/lib/types";

export function WithdrawalStatusBadge({ status }: { status: WithdrawalStatus }) {
  if (status === "paid")
    return (
      <Badge variant="money">
        <CheckCircle2 aria-hidden /> Paid
      </Badge>
    );
  if (status === "rejected")
    return (
      <Badge variant="danger">
        <XCircle aria-hidden /> Rejected · refunded
      </Badge>
    );
  return (
    <Badge variant="pending">
      <Clock3 aria-hidden /> In next batch
    </Badge>
  );
}

export function TxStatusBadge({ status }: { status: TransactionStatus }) {
  if (status === "pending")
    return (
      <Badge variant="pending">
        <Clock3 aria-hidden /> Verifying
      </Badge>
    );
  if (status === "reversed")
    return (
      <Badge variant="danger">
        <RotateCcw aria-hidden /> Reversed
      </Badge>
    );
  return (
    <Badge variant="neutral">
      <CheckCircle2 aria-hidden /> Completed
    </Badge>
  );
}
