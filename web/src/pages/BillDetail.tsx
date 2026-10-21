import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { api, newIdempotencyKey, type ApiProblem } from '../api/client';
import { withCsrfRetry } from '../api/csrf';
import { billingKeys, useBill, useCreditRefunds, usePayments } from '../api/queries';
import type { CreatePayment, CreditRefund, MutationResult, Payment, Statement } from '../api/types';
import { AdjustmentDialog } from '../components/AdjustmentDialog';
import { StatementView } from '../components/StatementView';
import { cx } from '../components/ui/cx';
import { Button, Dialog, DialogClose, DialogContent, EmptyState, Loading, Money, Panel, ProblemNotice, RowList, Select, Table, Td, TextField, Th, useToasts } from '../components/ui';
import { formatCentavos, formatDateTime, parsePesos } from '../lib/format';
import { isPaymentMethod, METHOD_LABEL, METHOD_MISSING, METHOD_OPTIONS, methodText, OR_HINT, officialReceiptError, officialReceiptText, officialReceiptToSend, paymentRefusal, typedOfficialReceipt, type PaymentField } from '../lib/payment';
import { useNarrow } from '../lib/media';
import { PageHeader } from '../shell/PageHeader';

export function BillDetailPage() {
  const { billNumber = '' } = useParams();
  const bill = useBill(billNumber);
  const payments = usePayments(billNumber);
  const [open, setOpen] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  // ADR0022: refunds exist only for an ended stay; read them on its final bill or when one is owed.
  const refundsWanted = !!bill.data && (bill.data.kind === 'final' || bill.data.creditRefundOwedCentavos > 0);
  const refunds = useCreditRefunds(bill.data?.tenancyCode ?? '', refundsWanted);
  const [paying, setPaying] = useState<CreditRefund | null>(null);
  // One focal point: on a bill with nothing due and a refund owed, the payout is the next action, not a payment.
  const refundFocus = !!bill.data && bill.data.balanceCentavos === 0 && bill.data.creditRefundOwedCentavos > 0;
  const firstOwed = refunds.data?.find(r => r.status === 'owed')?.refundCode;
  // With nothing left due, recording a payment is not the next action, so it is never the filled button.
  const paymentFocus = !!bill.data && bill.data.balanceCentavos > 0;
  const crumbs = [{ to: '/bills', label: 'Bills' }];

  if (bill.error) {
    const problem = bill.error as ApiProblem;
    return (
      <>
        <PageHeader title={problem.code === 'NOT_FOUND' ? 'Bill not found' : billNumber} crumbs={crumbs} />
        <ProblemNotice problem={problem} action={<Link to="/bills" className="lt-link">Back to bills</Link>} />
      </>
    );
  }
  if (!bill.data) return <Loading label="Loading bill" />;
  const b = bill.data;

  const refundPanel = refundsWanted ? (
    <div className={refundFocus ? 'mb-24' : 'mt-24'}>
            <Panel title="Credit refunds for this stay" flush>
              {refunds.isPending ? <Loading label="Loading credit refunds" /> : null}
              {refunds.error ? (
                <div className="p-16">
                  <ProblemNotice problem={refunds.error as ApiProblem} />
                </div>
              ) : null}
              {refunds.data && refunds.data.length === 0 ? (
                <EmptyState
                  title="No credit refund"
                  body="A refund appears here when credit is still left after the stay's bills are paid and the deposit settlement is posted."
                />
              ) : null}
              {refunds.data && refunds.data.length > 0 ? (
                <Table caption={`Credit refunds of ${b.tenancyCode}`}>
                  <thead>
                    <tr>
                      <Th>Refund</Th>
                      <Th>Payout</Th>
                      <Th numeric className="w-[136px]">Amount</Th>
                      {firstOwed ? (
                        <Th className="w-[152px]">
                          <span className="sr-only">Action</span>
                        </Th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody>
                    {refunds.data.map(r => (
                      <tr key={r.refundCode}>
                        <Td className="whitespace-nowrap">{r.refundCode}</Td>
                        <Td>
                          {r.status === 'paid' && r.paidAt ? (
                            <>
                              Paid, reference <span className="whitespace-nowrap">{r.transactionReference}</span>
                              <span className="mt-2 block text-sm tabular-nums text-ink-2">{formatDateTime(r.paidAt)}</span>
                            </>
                          ) : (
                            <span className="text-ink">Owed to the tenant</span>
                          )}
                        </Td>
                        <Td numeric size="md">
                          <Money centavos={r.amountCentavos} />
                        </Td>
                        {firstOwed ? (
                        <Td className="text-right">
                          {r.status === 'owed' ? (
                            <Button size="sm" variant={refundFocus && r.refundCode === firstOwed ? 'primary' : 'secondary'} onClick={() => setPaying(r)}>
                              Record payout
                            </Button>
                          ) : null}
                        </Td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : null}
            </Panel>
            <Dialog open={paying !== null} onOpenChange={next => (next ? null : setPaying(null))}>
              {paying ? <PayoutDialog refund={paying} billNumber={b.billNumber} onDone={() => setPaying(null)} /> : null}
            </Dialog>
    </div>
  ) : null;

  return (
    <>
      <PageHeader
        title={b.billNumber}
        crumbs={crumbs}
        actions={
          <>
            <Link to={`/stays/${encodeURIComponent(b.tenancyCode)}/deposit`} className="lt-link text-sm">
              Deposit for this stay
            </Link>
            <Link to={`/bills/${encodeURIComponent(b.billNumber)}/print`} className="lt-link ml-16 text-sm">
              Print statement
            </Link>
          </>
        }
      />
      <StatementView
        s={b}
        showCodes
        viewer="staff"
        action={
          // The bill's two actions. At lg the facts column is a third of 1024 and both buttons do not fit
          // side by side, so they stack at the column's full width; from xl, and below lg where the column
          // is the page width, they sit on one line.
          <div className="flex flex-wrap items-center gap-8 lg:flex-col lg:items-stretch xl:flex-row xl:items-center">
            <Dialog open={open} onOpenChange={setOpen}>
              <Button variant={paymentFocus ? 'primary' : 'secondary'} onClick={() => setOpen(true)}>
                Record payment
              </Button>
              {open ? <PaymentDialog bill={b} onDone={() => setOpen(false)} /> : null}
            </Dialog>
            <Dialog open={adjusting} onOpenChange={setAdjusting}>
              <Button variant="quiet" onClick={() => setAdjusting(true)}>
                Post adjustment
              </Button>
              {adjusting ? <AdjustmentDialog bill={b} onDone={() => setAdjusting(false)} /> : null}
            </Dialog>
          </div>
        }
      />
      <div className="mt-24 lg:ml-[calc((100%+24px)/3)]">
        {refundFocus ? refundPanel : null}
        <Panel title="Payments on this bill" flush>
          {payments.isPending ? <Loading label="Loading payments" /> : null}
          {payments.error ? (
            <div className="p-16">
              <ProblemNotice problem={payments.error as ApiProblem} />
            </div>
          ) : null}
          {payments.data && payments.data.length === 0 ? (
            <EmptyState title="No payments recorded" body="Record a payment when the tenant pays. The balance updates from the payments recorded here." />
          ) : null}
          {payments.data && payments.data.length > 0 ? <PaymentList billNumber={b.billNumber} payments={payments.data} /> : null}
        </Panel>
        {refundFocus ? null : refundPanel}
      </div>
    </>
  );
}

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
function PaymentList({ billNumber, payments }: { billNumber: string; payments: Payment[] }) {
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
 * POST /v1/credit-refunds/{id}/payout (contract 1.4.0, ADR0022 D5): the whole
 * refund is paid back and recorded with the transfer reference. One
 * Idempotency-Key per dialog; a refused attempt writes nothing, so the
 * corrected retry reuses it. A reference already used for a refund payout is
 * DUPLICATE_RESOURCE on the field; ALREADY_PAID means another user recorded it.
 */
function PayoutDialog({ refund, billNumber, onDone }: { refund: CreditRefund; billNumber: string; onDone(): void }) {
  const [reference, setReference] = useState('');
  const [local, setLocal] = useState<string | undefined>();
  const [key] = useState(newIdempotencyKey);
  const queryClient = useQueryClient();
  const push = useToasts(s => s.push);
  const save = useMutation<MutationResult, ApiProblem, string>({
    mutationFn: ref => api.post(`/v1/credit-refunds/${encodeURIComponent(refund.refundCode)}/payout`, 'MutationResult', { transactionReference: ref }, key),
    onSuccess: async (_result, ref) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: billingKeys.creditRefunds(refund.tenancyCode) }),
        queryClient.invalidateQueries({ queryKey: billingKeys.bill(billNumber) }),
        queryClient.invalidateQueries({ queryKey: ['bills'] }),
        queryClient.invalidateQueries({ queryKey: ['statement'] }),
        queryClient.invalidateQueries({ queryKey: billingKeys.statements }),
      ]);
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
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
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
        <div className="flex items-center justify-end gap-8 pt-8">
          <DialogClose asChild>
            <Button variant="quiet">Cancel</Button>
          </DialogClose>
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Recording payout">
            Record payout
          </Button>
        </div>
      </form>
    </DialogContent>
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
function PaymentDialog({ bill, onDone }: { bill: Statement; onDone(): void }) {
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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: billingKeys.bill(bill.billNumber) }),
        queryClient.invalidateQueries({ queryKey: billingKeys.payments(bill.billNumber) }),
        queryClient.invalidateQueries({ queryKey: ['bills'] }),
        queryClient.invalidateQueries({ queryKey: ['statement'] }),
        queryClient.invalidateQueries({ queryKey: billingKeys.statements }),
      ]);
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
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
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
        <div className="flex items-center justify-end gap-8 pt-8">
          <DialogClose asChild>
            <Button variant="quiet">Cancel</Button>
          </DialogClose>
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Recording payment">
            Record payment
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}
