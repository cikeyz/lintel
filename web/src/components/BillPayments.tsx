import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { refreshBilling } from '../api/billing';
import { api, newIdempotencyKey, type ApiProblem } from '../api/client';
import { withCsrfRetry } from '../api/csrf';
import { billingKeys } from '../api/queries';
import type { CreatePayment, MutationResult, Payment, Statement } from '../api/types';
import { formatCentavos, formatDateTime, parsePesos } from '../lib/format';
import { useNarrow } from '../lib/media';
import { isPaymentMethod, METHOD_LABEL, METHOD_MISSING, METHOD_OPTIONS, methodText, officialReceiptError, officialReceiptText, officialReceiptToSend, OR_HINT, paymentRefusal, typedOfficialReceipt, type PaymentField } from '../lib/payment';
import { Button, DialogClose, DialogContent, Money, ProblemNotice, RowList, Select, Table, Td, TextField, Th, useToasts } from './ui';
import { cx } from './ui/cx';
import { DialogActions, Form } from './ui/Form';

const receiptLink = (billNumber: string, reference: string) => `/bills/${encodeURIComponent(billNumber)}/receipts/${encodeURIComponent(reference)}`;
const recordedFact = (recorded: boolean, text: string) => <span className={recorded ? undefined : 'text-ink-2'}>{text}</span>;

/** Amount, with what the payment carried forward as credit under it only when there is any (ADR0021). */
function PaymentAmount({ p }: { p: Payment }) {
  return (
    <>
      <Money centavos={p.amountCentavos} />
      {p.creditForwardedCentavos > 0 ? (
        <span className="mt-2 block whitespace-nowrap text-sm text-ink-2">
          <Money centavos={p.creditForwardedCentavos} /> as credit
        </span>
      ) : null}
    </>
  );
}

/**
 * The bill's payments. Contract 1.9.0 (ADR0029 D10, D11): each shows its
 * method and OR number, "Not recorded" for a payment recorded without them
 * (every payment before migration 019). On a phone each payment is a block.
 */
export function PaymentList({ billNumber, payments }: { billNumber: string; payments: Payment[] }) {
  const narrow = useNarrow();
  if (narrow) {
    return (
      <RowList
        label={`Payments on ${billNumber}`}
        items={payments.map(p => ({
          key: p.transactionReference,
          title: (
            <span className="flex items-baseline justify-between gap-12">
              <span className="break-all">{p.transactionReference}</span>
              <Link to={receiptLink(billNumber, p.transactionReference)} className="lt-link shrink-0 text-sm font-regular" aria-label={`Receipt for ${p.transactionReference}`}>
                Receipt
              </Link>
            </span>
          ),
          facts: [
            ['Method', recordedFact(p.paymentMethod !== null, methodText(p.paymentMethod))],
            ['OR number', recordedFact(p.officialReceiptNumber !== null, officialReceiptText(p.officialReceiptNumber))],
            ['Recorded', <span className="tabular-nums">{formatDateTime(p.paidAt)}</span>],
            ['Amount', <PaymentAmount p={p} />],
          ],
        }))}
      />
    );
  }
  return (
    <Table caption={`Payments on ${billNumber}`}>
      <thead>
        <tr>
          <Th>Payment</Th>
          <Th>Method</Th>
          <Th>OR number</Th>
          <Th numeric>Amount</Th>
          <Th>
            <span className="sr-only">Receipt</span>
          </Th>
        </tr>
      </thead>
      <tbody>
        {payments.map(p => (
          <tr key={p.transactionReference}>
            <Td className="whitespace-nowrap">
              {p.transactionReference}
              <span className="mt-2 block text-sm tabular-nums text-ink-2">{formatDateTime(p.paidAt)}</span>
            </Td>
            <Td className={cx('whitespace-nowrap', p.paymentMethod ? undefined : 'text-ink-2')}>{methodText(p.paymentMethod)}</Td>
            <Td className={cx('whitespace-nowrap', p.officialReceiptNumber ? 'tabular-nums' : 'text-ink-2')}>{officialReceiptText(p.officialReceiptNumber)}</Td>
            <Td numeric size="md" className="whitespace-nowrap">
              <PaymentAmount p={p} />
            </Td>
            <Td className="text-right">
              <Link to={receiptLink(billNumber, p.transactionReference)} className="lt-link whitespace-nowrap" aria-label={`Receipt for ${p.transactionReference}`}>
                Receipt
              </Link>
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

/**
 * POST /v1/payments. One Idempotency-Key per dialog: a refused attempt writes
 * nothing, so the corrected retry reuses it. Contract 1.3.0 (ADR0021): an
 * amount above the remaining due is accepted and the excess becomes credit on
 * the same stay's next bill. The dialog says so before sending, and the
 * confirmation reads the carried-forward figure back from the server.
 * Contract 1.9.0 (ADR0029): the payment method is required and the OR number
 * optional; the OR number is turned to capitals as it is typed and checked
 * with the contract pattern before sending. A taken OR number at the bill's
 * property (409 on officialReceiptNumber) and a 400 land on their fields in
 * plain copy (lib/payment.ts).
 */
export function PaymentDialog({ bill, onDone }: { bill: Statement; onDone(): void }) {
  const [reference, setReference] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [receipt, setReceipt] = useState('');
  const [local, setLocal] = useState<Partial<Record<PaymentField, string>>>({});
  // A field refusal from the server stays on its field until that field is edited.
  const [cleared, setCleared] = useState<Partial<Record<PaymentField, boolean>>>({});
  const [key] = useState(newIdempotencyKey);
  const queryClient = useQueryClient();
  const push = useToasts(s => s.push);
  const save = useMutation<MutationResult, ApiProblem, CreatePayment>({
    mutationFn: body => withCsrfRetry(() => api.post('/v1/payments', 'MutationResult', body, key)),
    onMutate: () => setCleared({}),
    onSuccess: async (_result, body) => {
      await refreshBilling(queryClient);
      const ref = body.transactionReference;
      const saved = queryClient.getQueryData<Payment[]>(billingKeys.payments(bill.billNumber))?.find(p => p.transactionReference === ref);
      const credit = saved?.creditForwardedCentavos ?? 0;
      const paid = `${formatCentavos(body.amountCentavos)} by ${METHOD_LABEL[body.paymentMethod]} on ${bill.billNumber}, reference ${ref}${body.officialReceiptNumber ? `, OR ${body.officialReceiptNumber}` : ''}.`;
      push('Payment recorded', credit > 0 ? `${paid} ${formatCentavos(credit)} carried forward as credit to the next bill.` : paid);
      onDone();
    },
  });

  const refusal = paymentRefusal(save.error);
  const fromServer = (field: PaymentField) => (cleared[field] ? undefined : refusal.fields[field]);
  const referenceError = local.transactionReference ?? fromServer('transactionReference');
  const amountError = local.amountCentavos ?? fromServer('amountCentavos');
  const methodError = local.paymentMethod ?? fromServer('paymentMethod');
  const receiptError = local.officialReceiptNumber ?? fromServer('officialReceiptNumber');
  const entered = parsePesos(amount);
  const excess = entered !== null && entered > bill.balanceCentavos ? entered - bill.balanceCentavos : 0;
  const creditNote =
    excess > 0 && !amountError
      ? bill.balanceCentavos > 0
        ? `${formatCentavos(excess)} above the ${formatCentavos(bill.balanceCentavos)} still due. It will be carried forward as credit to the next bill of this stay.`
        : `Nothing is due on this bill. The full amount will be carried forward as credit to the next bill of this stay.`
      : null;

  const edited = (field: PaymentField) => {
    setLocal(l => ({ ...l, [field]: undefined }));
    setCleared(c => ({ ...c, [field]: true }));
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const centavos = parsePesos(amount);
    const next: Partial<Record<PaymentField, string>> = {
      paymentMethod: isPaymentMethod(method) ? undefined : METHOD_MISSING,
      transactionReference: reference.trim() ? undefined : 'Enter the reference printed on the receipt or transfer.',
      officialReceiptNumber: officialReceiptError(receipt),
      amountCentavos: centavos === null || centavos <= 0 ? 'Enter an amount in pesos, for example 2,550.00.' : undefined,
    };
    setLocal(next);
    if (Object.values(next).some(Boolean) || centavos === null || !isPaymentMethod(method)) return;
    const number = officialReceiptToSend(receipt);
    if (number !== receipt) setReceipt(number ?? '');
    save.mutate({
      billNumber: bill.billNumber,
      transactionReference: reference.trim(),
      amountCentavos: centavos,
      currency: 'PHP',
      paymentMethod: method,
      ...(number ? { officialReceiptNumber: number } : {}),
    });
  }

  return (
    <DialogContent title="Record payment" description={`Bill ${bill.billNumber}. Still due on this bill: ${formatCentavos(bill.balanceCentavos)}.`}>
      <Form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !refusal.onFields ? <ProblemNotice problem={save.error} /> : null}
        <Select
          label="Payment method"
          placeholder="Choose how the tenant paid"
          value={method}
          options={METHOD_OPTIONS}
          error={methodError}
          fullWidth
          onChange={value => {
            setMethod(value);
            edited('paymentMethod');
          }}
        />
        <TextField
          label="Transaction reference"
          hint="The reference on the receipt or bank transfer. Each reference is recorded once."
          autoComplete="off"
          value={reference}
          error={referenceError}
          onChange={e => {
            setReference(e.target.value);
            edited('transactionReference');
          }}
        />
        <TextField
          label="OR number"
          hint={OR_HINT}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={receipt}
          error={receiptError}
          onChange={e => {
            // Uppercase as typed, keeping the caret where it was.
            const el = e.target;
            const up = typedOfficialReceipt(el.value);
            if (up !== el.value && up.length === el.value.length) {
              const [start, end] = [el.selectionStart, el.selectionEnd];
              el.value = up;
              if (start !== null && end !== null) el.setSelectionRange(start, end);
            }
            setReceipt(up);
            edited('officialReceiptNumber');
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
            edited('amountCentavos');
          }}
        />
        <p role="status" className="text-sm text-ink empty:hidden">
          {creditNote}
        </p>
        {save.error && refusal.onFields ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
        <DialogActions>
          <DialogClose asChild>
            <Button variant="quiet">Cancel</Button>
          </DialogClose>
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Recording payment">
            Record payment
          </Button>
        </DialogActions>
      </Form>
    </DialogContent>
  );
}
