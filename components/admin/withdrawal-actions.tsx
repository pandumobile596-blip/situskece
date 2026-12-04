"use client";

import { useActionState, useState } from "react";
import { markWithdrawalPaid, rejectWithdrawal } from "@/app/actions/admin";
import { FormMessage, SubmitButton } from "@/components/app/form-bits";
import { Input } from "@/components/ui/input";

export function WithdrawalActions({ id }: { id: string }) {
  const [paidState, paidAction] = useActionState(markWithdrawalPaid, null);
  const [rejState, rejAction] = useActionState(rejectWithdrawal, null);
  const [note, setNote] = useState("");
  const state = rejState ?? paidState;

  if (paidState?.ok || rejState?.ok) return <FormMessage state={state} className="text-xs" />;

  return (
    <div className="min-w-[230px] space-y-2">
      <Input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note / PayPal batch id / rejection reason"
        className="h-9 text-xs"
        aria-label="Admin note"
      />
      <div className="flex gap-2">
        <form action={paidAction} className="flex-1">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="note" value={note} />
          <SubmitButton variant="money" size="sm" className="w-full">
            Mark paid
          </SubmitButton>
        </form>
        <form
          action={rejAction}
          className="flex-1"
          onSubmit={(e) => {
            if (!confirm("Reject this cashout and refund the points to the user's Available balance?")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="note" value={note} />
          <SubmitButton variant="destructive" size="sm" className="w-full">
            Reject &amp; refund
          </SubmitButton>
        </form>
      </div>
      {state && !state.ok && <FormMessage state={state} className="text-xs" />}
    </div>
  );
}
