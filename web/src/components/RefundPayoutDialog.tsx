import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { refreshBilling } from '../api/billing';
import { api, newIdempotencyKey, type ApiProblem } from '../api/client';
import type { CreditRefund, MutationResult } from '../api/types';
import { formatCentavos } from '../lib/format';
import { Button, DialogClose, DialogContent, ProblemNotice, TextField, useToasts } from './ui';
import { DialogActions, Form } from './ui/Form';

/**
 * POST /v1/credit-refunds/{id}/payout (contract 1.4.0, ADR0022 D5): the whole
 * refund is paid back and recorded with the transfer reference. One
 * Idempotency-Key per dialog; a refused attempt writes nothing, so the
 * corrected retry reuses it. A reference already used for a refund payout is
 * DUPLICATE_RESOURCE on the field; ALREADY_PAID means another user recorded it.
 */
export function PayoutDialog({ refund, onDone }: { refund: CreditRefund; onDone(): void }) {
  const [reference, setReference] = useState('');
  const [local, setLocal] = useState<string | undefined>();
  const [key] = useState(newIdempotencyKey);
  const queryClient = useQueryClient();
  const push = useToasts(s => s.push);
  const save = useMutation<MutationResult, ApiProblem, string>({
    mutationFn: ref => api.post(`/v1/credit-refunds/${encodeURIComponent(refund.refundCode)}/payout`, 'MutationResult', { transactionReference: ref }, key),
    onSuccess: async (_result, ref) => {
      await refreshBilling(queryClient);
      push('Refund payout recorded', `${formatCentavos(refund.amountCentavos)} paid back for ${refund.tenancyCode}, reference ${ref}.`);
      onDone();
    },
  });
  const duplicate = save.error?.code === 'DUPLICATE_RESOURCE';
  const referenceError = local ?? (duplicate ? 'This reference is already recorded for a refund payout. Enter the reference of this transfer.' : undefined);

  function submit(event: FormEvent) {
    event.preventDefault();
    const ref = reference.trim();
    const next = ref ? undefined : 'Enter the reference of the transfer or receipt.';
    setLocal(next);
    if (next) return;
    save.mutate(ref);
  }

  return (
    <DialogContent
      title="Record refund payout"
      description={
        <>
          Refund <span className="whitespace-nowrap">{refund.refundCode}</span> of {formatCentavos(refund.amountCentavos)} to the tenant of{' '}
          <span className="whitespace-nowrap">{refund.tenancyCode}</span>. Pay back the whole amount, then record the transfer here.
        </>
      }
    >
      <Form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error?.code === 'ALREADY_PAID' ? (
          <p role="alert" className="text-md font-strong text-danger">
            This refund is already paid out. Close this dialog to see the recorded payout.
          </p>
        ) : null}
        {save.error && !duplicate && save.error.code !== 'ALREADY_PAID' ? <ProblemNotice problem={save.error} /> : null}
        <TextField
          label="Transaction reference"
          hint="The reference of the transfer or receipt. Each reference is recorded once."
          autoComplete="off"
          value={reference}
          error={referenceError}
          onChange={e => {
            setReference(e.target.value);
            setLocal(undefined);
          }}
        />
        {save.error && (duplicate || save.error.code === 'ALREADY_PAID') ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
        <DialogActions>
          <DialogClose asChild>
            <Button variant="quiet">Cancel</Button>
          </DialogClose>
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Recording payout">
            Record payout
          </Button>
        </DialogActions>
      </Form>
    </DialogContent>
  );
}
