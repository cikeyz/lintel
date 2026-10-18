// Bill adjustment entry (FR-006 append-only history; BR-BILL-07/10/11;
// wire-rules.md "Add corrections as audited nonzero adjustments, not edits to
// posted history"). POST /v1/bills/{id}/adjustments with a signed nonzero
// amount and a reason; the server appends one adjustment line (item key
// adj:<n>) and never edits a posted line. One Idempotency-Key per dialog: a
// refused attempt writes nothing, so the corrected retry reuses it.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, newIdempotencyKey, type ApiProblem } from '../api/client';
import { fieldErrors } from '../api/problems';
import { billingKeys } from '../api/queries';
import type { MutationResult, Statement } from '../api/types';
import { formatCentavos, parsePesos } from '../lib/format';
import { Button, DialogClose, DialogContent, ProblemNotice, Select, TextArea, TextField, useToasts } from './ui';

type Direction = 'charge' | 'credit';

export function AdjustmentDialog({ bill, onDone }: { bill: Statement; onDone(): void }) {
  const [direction, setDirection] = useState<Direction | ''>('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [local, setLocal] = useState<{ direction?: string; amount?: string; reason?: string }>({});
  const [key] = useState(newIdempotencyKey);
  const queryClient = useQueryClient();
  const push = useToasts(s => s.push);
  const save = useMutation<MutationResult, ApiProblem, { amountCentavos: number; reason: string }>({
    mutationFn: body => api.post(`/v1/bills/${encodeURIComponent(bill.billNumber)}/adjustments`, 'MutationResult', { ...body, currency: 'PHP' }, key),
    onSuccess: async (_r, body) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: billingKeys.bill(bill.billNumber) }),
        queryClient.invalidateQueries({ queryKey: ['bills'] }),
        queryClient.invalidateQueries({ queryKey: ['statement'] }),
        queryClient.invalidateQueries({ queryKey: billingKeys.statements }),
      ]);
      push(
        'Adjustment posted',
        body.amountCentavos > 0
          ? `${formatCentavos(body.amountCentavos)} added to ${bill.billNumber}.`
          : `${formatCentavos(-body.amountCentavos)} taken off ${bill.billNumber}.`,
      );
      onDone();
    },
  });
  const server = fieldErrors(save.error);
  const amountError = local.amount ?? server.amountCentavos;
  const reasonError = local.reason ?? server.reason;
  const fieldProblem = !!server.amountCentavos || !!server.reason;

  function submit(event: FormEvent) {
    event.preventDefault();
    const centavos = parsePesos(amount);
    const next = {
      direction: direction ? undefined : 'Choose whether the adjustment adds to the bill or takes off it.',
      amount: centavos === null || centavos <= 0 ? 'Enter an amount in pesos above zero, for example 250.00.' : undefined,
      reason: reason.trim() ? undefined : 'Say why the bill changes. The reason prints as the line on the statement.',
    };
    setLocal(next);
    if (next.direction || next.amount || next.reason || centavos === null) return;
    save.mutate({ amountCentavos: direction === 'credit' ? -centavos : centavos, reason: reason.trim() });
  }

  return (
    <DialogContent
      title="Post adjustment"
      description={`Bill ${bill.billNumber}. The adjustment becomes a new line on the bill. Posted lines are never edited; to correct an adjustment, post another one.`}
    >
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !fieldProblem ? <ProblemNotice problem={save.error} /> : null}
        <Select
          label="Adjustment"
          value={direction}
          error={local.direction}
          options={[
            { value: 'charge', label: 'Add to the bill' },
            { value: 'credit', label: 'Take off the bill' },
          ]}
          onChange={v => {
            setDirection(v as Direction);
            setLocal(l => ({ ...l, direction: undefined }));
          }}
        />
        <TextField
          label="Amount in pesos"
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          error={amountError}
          onChange={e => {
            setAmount(e.target.value);
            setLocal(l => ({ ...l, amount: undefined }));
          }}
        />
        <TextArea
          label="Reason"
          hint="Shown on the statement as the description of the new line."
          value={reason}
          error={reasonError}
          onChange={e => {
            setReason(e.target.value);
            setLocal(l => ({ ...l, reason: undefined }));
          }}
        />
        {fieldProblem && save.error ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
        <div className="flex items-center justify-end gap-8 pt-8">
          <DialogClose asChild>
            <Button variant="quiet">Cancel</Button>
          </DialogClose>
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Posting adjustment">
            Post adjustment
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}
