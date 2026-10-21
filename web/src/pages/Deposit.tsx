// Deposit entry for one stay (FR-007 move-out settlement; BR-TEN-05, BR-PAY-04;
// flow-specs.md Move-out: "Settlement shows hold/apply/refund and exact
// remaining balance; never show a second payment for a deposit application").
// Reads GET /v1/tenancies/{id} and GET /v1/tenancies/{id}/deposit-settlements;
// posts POST /v1/tenancies/{id}/deposit-settlements with one Idempotency-Key
// per dialog. The kind sets the direction (wire-rules.md): deposit_hold adds to
// the pool, deposit_apply credits the stay's final bill, refund pays back,
// settlement (amount 0) closes a reconciled pool. The still-held figure is the
// sum of the server's entries; the server checks conservation again and its
// answer wins (422 rule FR-007, 409 ALREADY_PAID above the final bill's due).
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { api, newIdempotencyKey, type ApiProblem } from '../api/client';
import { fieldErrors } from '../api/problems';
import { billingKeys, ledgerKeys, useDepositSettlements, useStayBills, useTenancy } from '../api/queries';
import type { DepositSettlement, MutationResult, Statement } from '../api/types';
import { Button, Dialog, DialogClose, DialogContent, EmptyState, Loading, Money, Panel, ProblemNotice, RowList, Select, Table, Td, TextField, Th, useToasts } from '../components/ui';
import { formatCentavos, formatDateTime, parsePesos } from '../lib/format';
import { useNarrow } from '../lib/media';
import { PageHeader } from '../shell/PageHeader';

type Kind = DepositSettlement['kind'];

export const DEPOSIT_KIND: Record<Kind, string> = {
  deposit_hold: 'Deposit received',
  deposit_apply: 'Applied to the final bill',
  refund: 'Refunded to the tenant',
  settlement: 'Deposit settled',
};

/** Held, applied or refunded, and still held, from the server's entries (centavos). */
export function depositPool(entries: DepositSettlement[]) {
  const held = entries.filter(e => e.kind === 'deposit_hold').reduce((n, e) => n + e.amountCentavos, 0);
  const applied = entries.filter(e => e.kind === 'deposit_apply').reduce((n, e) => n + e.amountCentavos, 0);
  const refunded = entries.filter(e => e.kind === 'refund').reduce((n, e) => n + e.amountCentavos, 0);
  return { held, applied, refunded, left: held - applied - refunded, settled: entries.some(e => e.kind === 'settlement') };
}

export function DepositPage() {
  const { tenancyCode = '' } = useParams();
  const stay = useTenancy(tenancyCode);
  const entries = useDepositSettlements(tenancyCode, !!stay.data);
  const [open, setOpen] = useState(false);
  const narrow = useNarrow();
  // ADR0037 D8: the deposit page sits under Stays, below its stay.
  const crumbs = [
    { to: '/stays', label: 'Stays' },
    { to: `/stays/${encodeURIComponent(tenancyCode)}`, label: tenancyCode },
  ];
  const error = (stay.error ?? entries.error) as ApiProblem | null;

  if (error) {
    return (
      <>
        <PageHeader title={error.code === 'NOT_FOUND' ? 'Stay not found' : 'Deposit'} crumbs={error.code === 'NOT_FOUND' ? crumbs.slice(0, 1) : crumbs} />
        <ProblemNotice problem={error} action={<Link to="/stays" className="lt-link">Back to stays</Link>} />
      </>
    );
  }
  if (!stay.data || !entries.data) return <Loading label="Loading deposit" />;
  const t = stay.data;
  const list = entries.data;
  const pool = depositPool(list);
  const uses = [
    pool.applied ? `${formatCentavos(pool.applied)} applied to the final bill` : null,
    pool.refunded ? `${formatCentavos(pool.refunded)} refunded` : null,
  ].filter(Boolean);
  const summary = pool.settled
    ? `Settled. ${formatCentavos(pool.held)} was held${uses.length ? `: ${uses.join(' and ')}` : ''}.`
    : list.length === 0
      ? `No deposit is recorded yet. The stay's agreed deposit is ${formatCentavos(t.depositAmountCentavos)}.`
      : `${formatCentavos(pool.held)} received, ${formatCentavos(pool.applied + pool.refunded)} applied or refunded.`;

  return (
    <>
      <PageHeader title="Deposit" crumbs={crumbs} summary={summary} />
      <div className="grid grid-cols-1 gap-24 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="text-sm text-ink-2">Still held</p>
          <p className="lt-display mt-2 text-2xl font-heavy tabular-nums text-ink">{formatCentavos(pool.left)}</p>
          {pool.settled ? (
            <p className="mt-8 text-md text-ink">This deposit is settled. No more entries can be posted.</p>
          ) : (
            <div className="mt-16">
              <Dialog open={open} onOpenChange={setOpen}>
                <Button variant="primary" onClick={() => setOpen(true)}>
                  Post deposit entry
                </Button>
                {open ? <DepositDialog tenancyCode={t.tenancyCode} stayEnded={t.status !== 'active'} agreed={t.depositAmountCentavos} left={pool.left} hasEntries={list.length > 0} onDone={() => setOpen(false)} /> : null}
              </Dialog>
            </div>
          )}
          <dl className="mt-24 grid grid-cols-[max-content_1fr] gap-x-24 gap-y-6 text-md">
            <dt className="text-ink-2">Tenant</dt>
            <dd>
              {t.tenantName}
              <span className="block text-sm text-ink-2">{t.tenantCode}</span>
            </dd>
            <dt className="text-ink-2">Stay status</dt>
            <dd>{t.status === 'active' ? 'Active' : 'Ended'}</dd>
            <dt className="text-ink-2">Agreed deposit</dt>
            <dd>
              <Money centavos={t.depositAmountCentavos} />
            </dd>
          </dl>
        </div>
        <div className="lg:col-span-8">
          <Panel title="Deposit entries" flush>
            {list.length === 0 ? (
              <EmptyState title="No deposit entries yet" body="Post the deposit received from the tenant first. Applications, refunds and the settlement follow at move-out." />
            ) : narrow ? (
              <RowList
                label={`Deposit entries of ${t.tenancyCode}`}
                items={list.map((e, i) => ({
                  key: String(i),
                  title: DEPOSIT_KIND[e.kind],
                  facts: [
                    ['Amount', <Money centavos={e.amountCentavos} />],
                    ...(e.billNumber ? ([['Bill', <span className="break-all">{e.billNumber}</span>]] as [string, ReactNode][]) : []),
                    ['Posted', formatDateTime(e.createdAt)],
                  ],
                }))}
              />
            ) : (
              <Table caption={`Deposit entries of ${t.tenancyCode}`}>
                <thead>
                  <tr>
                    <Th>Entry</Th>
                    <Th>Bill</Th>
                    <Th className="w-[176px]">Posted</Th>
                    <Th numeric className="w-[136px]">Amount</Th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((e, i) => (
                    <tr key={i}>
                      <Td size="md">{DEPOSIT_KIND[e.kind]}</Td>
                      <Td>
                        {e.billNumber ? (
                          <Link to={`/bills/${encodeURIComponent(e.billNumber)}`} className="lt-link whitespace-nowrap">
                            {e.billNumber}
                          </Link>
                        ) : null}
                      </Td>
                      <Td className="whitespace-nowrap tabular-nums">{formatDateTime(e.createdAt)}</Td>
                      <Td numeric size="md">
                        {e.kind === 'settlement' ? null : <Money centavos={e.kind === 'deposit_hold' ? e.amountCentavos : -e.amountCentavos} />}
                      </Td>
                    </tr>
                  ))}
                </tbody>
                <tbody className="border-t-2 border-concrete">
                  <tr>
                    <Td size="md" className="border-b-0 font-strong" colSpan={3}>
                      Still held
                    </Td>
                    <Td numeric size="md" className="border-b-0 font-strong">
                      <Money centavos={pool.left} />
                    </Td>
                  </tr>
                </tbody>
              </Table>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

const KIND_HELP: Record<Kind, string> = {
  deposit_hold: 'Money the tenant paid as deposit. It adds to what is held.',
  deposit_apply: "Uses held deposit to pay the stay's final bill. It is not a payment and does not need a receipt.",
  refund: 'Deposit paid back to the tenant. It leaves what is held.',
  settlement: 'Closes the deposit once nothing is still held. No entry can be posted after it.',
};

/** Server refusals of the conservation rule (422, rule FR-007) by their reason, in plain copy. */
export function depositRefusalCopy(problem: ApiProblem): string | undefined {
  if (problem.code !== 'UNPROCESSABLE') return undefined;
  if (/already settled/i.test(problem.detail)) return 'This deposit is already settled. Nothing more can be posted to it.';
  if (/exceeds the held balance/i.test(problem.detail)) return 'The amount is more than the deposit still held. Lower the amount.';
  if (/not reconciled/i.test(problem.detail)) return 'The deposit cannot be settled while some of it is still held. Apply or refund the rest first.';
  return undefined;
}

function DepositDialog({ tenancyCode, stayEnded, agreed, left, hasEntries, onDone }: { tenancyCode: string; stayEnded: boolean; agreed: number; left: number; hasEntries: boolean; onDone(): void }) {
  const [kind, setKind] = useState<Kind | ''>(hasEntries ? '' : 'deposit_hold');
  const [amount, setAmount] = useState(hasEntries ? '' : formatCentavos(agreed).replace('₱', ''));
  const [billNumber, setBillNumber] = useState('');
  const [local, setLocal] = useState<{ kind?: string; amount?: string; bill?: string }>({});
  const [key] = useState(newIdempotencyKey);
  const bills = useStayBills(tenancyCode, kind === 'deposit_apply');
  const finals = (bills.data ?? []).filter(b => b.kind === 'final');
  const queryClient = useQueryClient();
  const push = useToasts(s => s.push);

  const save = useMutation<MutationResult, ApiProblem, { kind: Kind; amountCentavos: number; billNumber?: string }>({
    mutationFn: body => api.post(`/v1/tenancies/${encodeURIComponent(tenancyCode)}/deposit-settlements`, 'MutationResult', { ...body, currency: 'PHP' }, key),
    onSuccess: async (_r, body) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ledgerKeys.deposits(tenancyCode) }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.stayBills(tenancyCode) }),
        queryClient.invalidateQueries({ queryKey: ['bills'] }),
        queryClient.invalidateQueries({ queryKey: ['bill'] }),
        queryClient.invalidateQueries({ queryKey: ['statement'] }),
        queryClient.invalidateQueries({ queryKey: billingKeys.statements }),
      ]);
      push(
        'Deposit entry posted',
        body.kind === 'settlement'
          ? `The deposit of ${tenancyCode} is settled.`
          : `${DEPOSIT_KIND[body.kind]}: ${formatCentavos(body.amountCentavos)} on ${tenancyCode}${body.billNumber ? `, bill ${body.billNumber}` : ''}.`,
      );
      onDone();
    },
  });

  const server = fieldErrors(save.error);
  const refusal = save.error ? depositRefusalCopy(save.error) : undefined;
  const overDue = save.error?.code === 'ALREADY_PAID';
  const chosenFinal = finals.find(b => b.billNumber === billNumber);
  const amountError =
    local.amount ?? (overDue ? `More than what is still due on the final bill${chosenFinal ? ` (${formatCentavos(chosenFinal.balanceCentavos)})` : ''}. Lower the amount.` : server.amountCentavos);
  const billError = local.bill ?? server.billNumber;
  const fieldProblem = overDue || !!server.billNumber || !!server.amountCentavos;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!kind) {
      setLocal({ kind: 'Choose what this entry records.' });
      return;
    }
    if (kind === 'settlement') {
      const next = left !== 0 ? { kind: `${formatCentavos(left)} is still held. Apply or refund it before settling.` } : {};
      setLocal(next);
      if (next.kind) return;
      save.mutate({ kind, amountCentavos: 0 });
      return;
    }
    const centavos = parsePesos(amount);
    const outflow = kind === 'deposit_apply' || kind === 'refund';
    const next = {
      amount:
        centavos === null || centavos <= 0
          ? 'Enter an amount in pesos, for example 4,000.00.'
          : outflow && centavos > left
            ? `Only ${formatCentavos(left)} is still held. Lower the amount.`
            : undefined,
      bill: kind === 'deposit_apply' && !billNumber ? "Choose the stay's final bill." : undefined,
    };
    setLocal(next);
    if (next.amount || next.bill || centavos === null) return;
    save.mutate(kind === 'deposit_apply' ? { kind, amountCentavos: centavos, billNumber } : { kind, amountCentavos: centavos });
  }

  const options = (Object.keys(DEPOSIT_KIND) as Kind[]).map(k => ({ value: k, label: DEPOSIT_KIND[k] }));

  return (
    <DialogContent title="Post deposit entry" description={`Stay ${tenancyCode}. Still held: ${formatCentavos(left)}. Posted entries cannot be edited.`}>
      <form onSubmit={submit} className="flex flex-col gap-16" noValidate>
        {refusal && save.error ? <ProblemNotice problem={save.error} copy={refusal} /> : null}
        {save.error && !refusal && !fieldProblem ? <ProblemNotice problem={save.error} /> : null}
        <Select
          label="Entry"
          value={kind}
          options={options}
          error={local.kind}
          hint={kind ? KIND_HELP[kind] : undefined}
          onChange={v => {
            setKind(v as Kind);
            setLocal({});
          }}
        />
        {kind === 'deposit_apply' ? (
          bills.isPending ? (
            <Loading label="Loading the stay's bills" />
          ) : finals.length === 0 ? (
            <p role="alert" className="text-md text-danger">
              {stayEnded ? 'This stay has no final bill yet. The final bill is issued when the stay is closed.' : 'This stay is still active, so it has no final bill. Apply the deposit after the stay is closed.'}
            </p>
          ) : (
            <Select
              label="Final bill"
              value={billNumber}
              options={finals.map((b: Statement) => ({ value: b.billNumber, label: `${b.billNumber}, ${formatCentavos(b.balanceCentavos)} due` }))}
              error={billError}
              onChange={v => {
                setBillNumber(v);
                setLocal(l => ({ ...l, bill: undefined }));
              }}
            />
          )
        ) : null}
        {kind && kind !== 'settlement' ? (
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
        ) : null}
        {fieldProblem && save.error ? <p className="text-sm text-ink-2">Server reason: {save.error.detail}</p> : null}
        <div className="flex items-center justify-end gap-8 pt-8">
          <DialogClose asChild>
            <Button variant="quiet">Cancel</Button>
          </DialogClose>
          <Button type="submit" variant="primary" loading={save.isPending} loadingLabel="Posting entry">
            Post entry
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}
