import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { api, newIdempotencyKey, type ApiProblem } from '../api/client';
import { fieldErrors } from '../api/problems';
import { billingKeys, useBill, usePayments } from '../api/queries';
import type { MutationResult, Payment, Statement } from '../api/types';
import { StatementView } from '../components/StatementView';
import { Button, Dialog, DialogClose, DialogContent, EmptyState, Loading, Money, Panel, ProblemNotice, Table, Td, TextField, Th, useToasts } from '../components/ui';
import { formatCentavos, formatDateTime, parsePesos } from '../lib/format';
import { PageHeader } from '../shell/PageHeader';

export function BillDetailPage() {
  const { billNumber = '' } = useParams();
  const bill = useBill(billNumber);
  const payments = usePayments(billNumber);
  const [open, setOpen] = useState(false);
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

  return (
    <>
      <PageHeader
        title={b.billNumber}
        crumbs={crumbs}
      />
      <StatementView
        s={b}
        showCodes
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <Button variant="primary" onClick={() => setOpen(true)}>
              Record payment
            </Button>
            {open ? <PaymentDialog bill={b} onDone={() => setOpen(false)} /> : null}
          </Dialog>
        }
      />
      <div className="mt-24 lg:ml-[calc((100%+24px)/3)]">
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
          {payments.data && payments.data.length > 0 ? (
            <Table caption={`Payments on ${b.billNumber}`}>
              <thead>
                <tr>
                  <Th>Reference</Th>
                  <Th>Recorded</Th>
                  <Th numeric className="w-[136px]">Amount</Th>
                  <Th numeric className="w-[176px]">Carried forward</Th>
                </tr>
              </thead>
              <tbody>
                {payments.data.map(p => (
                  <tr key={p.transactionReference}>
                    <Td>{p.transactionReference}</Td>
                    <Td className="tabular-nums">{formatDateTime(p.paidAt)}</Td>
                    <Td numeric size="md">
                      <Money centavos={p.amountCentavos} />
                    </Td>
                    <Td numeric size="md">
                      <Money centavos={p.creditForwardedCentavos} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : null}
        </Panel>
      </div>
    </>
  );
}

/**
 * POST /v1/payments. One Idempotency-Key per dialog: a refused attempt writes
 * nothing, so the corrected retry reuses it. Contract 1.3.0 (ADR0021): an
 * amount above the remaining due is accepted and the excess becomes credit on
 * the same stay's next bill. The dialog says so before sending, and the
 * confirmation reads the carried-forward figure back from the server.
 */
function PaymentDialog({ bill, onDone }: { bill: Statement; onDone(): void }) {
  const [reference, setReference] = useState('');
  const [amount, setAmount] = useState('');
  const [local, setLocal] = useState<{ reference?: string; amount?: string }>({});
  const [key] = useState(newIdempotencyKey);
  const queryClient = useQueryClient();
  const push = useToasts(s => s.push);
  const save = useMutation<MutationResult, ApiProblem, number>({
    mutationFn: centavos =>
      api.post('/v1/payments', 'MutationResult', { billNumber: bill.billNumber, transactionReference: reference.trim(), amountCentavos: centavos, currency: 'PHP' }, key),
    onSuccess: async (_result, centavos) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: billingKeys.bill(bill.billNumber) }),
        queryClient.invalidateQueries({ queryKey: billingKeys.payments(bill.billNumber) }),
        queryClient.invalidateQueries({ queryKey: ['bills'] }),
        queryClient.invalidateQueries({ queryKey: ['statement'] }),
        queryClient.invalidateQueries({ queryKey: billingKeys.statements }),
      ]);
      const ref = reference.trim();
      const saved = queryClient.getQueryData<Payment[]>(billingKeys.payments(bill.billNumber))?.find(p => p.transactionReference === ref);
      const credit = saved?.creditForwardedCentavos ?? 0;
      push(
        'Payment recorded',
        credit > 0
          ? `${formatCentavos(centavos)} on ${bill.billNumber}, reference ${ref}. ${formatCentavos(credit)} carried forward as credit to the next bill.`
          : `${formatCentavos(centavos)} on ${bill.billNumber}, reference ${ref}.`,
      );
      onDone();
    },
  });

  const server = fieldErrors(save.error);
  const fieldProblem = save.error?.code === 'DUPLICATE_RESOURCE';
  const referenceError =
    local.reference ?? (save.error?.code === 'DUPLICATE_RESOURCE' ? 'This reference is already recorded on a bill. Check the receipt and enter its own reference.' : server.transactionReference);
  const amountError = local.amount ?? server.amountCentavos;
  const entered = parsePesos(amount);
  const excess = entered !== null && entered > bill.balanceCentavos ? entered - bill.balanceCentavos : 0;
  const creditNote =
    excess > 0 && !amountError
      ? bill.balanceCentavos > 0
        ? `${formatCentavos(excess)} above the ${formatCentavos(bill.balanceCentavos)} still due. It will be carried forward as credit to the next bill of this stay.`
        : `Nothing is due on this bill. The full amount will be carried forward as credit to the next bill of this stay.`
      : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    const centavos = parsePesos(amount);
    const next = {
      reference: reference.trim() ? undefined : 'Enter the reference printed on the receipt or transfer.',
      amount: centavos === null || centavos <= 0 ? 'Enter an amount in pesos, for example 2,550.00.' : undefined,
    };
    setLocal(next);
    if (next.reference || next.amount || centavos === null) return;
    save.mutate(centavos);
  }

  return (
    <DialogContent title="Record payment" description={`Bill ${bill.billNumber}. Still due on this bill: ${formatCentavos(bill.balanceCentavos)}.`}>
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {save.error && !fieldProblem ? <ProblemNotice problem={save.error} /> : null}
        <TextField
          label="Transaction reference"
          hint="The reference on the receipt or bank transfer. Each reference is recorded once."
          autoComplete="off"
          value={reference}
          error={referenceError}
          onChange={e => {
            setReference(e.target.value);
            setLocal(l => ({ ...l, reference: undefined }));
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
        <p role="status" className="text-sm text-ink empty:hidden">
          {creditNote}
        </p>
        {save.error && fieldProblem ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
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
