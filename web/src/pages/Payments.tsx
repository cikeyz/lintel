// A tenant's own payments (FR-003, FR-005; ADR0034, contract 1.14.0). GET
// /v1/payments answers a tenant with the payments of its own bills only, so
// every row here is the caller's: when it was received, on which bill, how it
// was paid and the OR number staff recorded ("Not recorded" when none, ADR0029
// D10). Each row opens its printable acknowledgement receipt. On a phone each
// payment is one block, with no sideways scroll.
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useMyPayments } from '../api/queries';
import type { Payment } from '../api/types';
import { EmptyState, Loading, Money, Panel, ProblemNotice, RowList, Table, Td, Th } from '../components/ui';
import { cx } from '../components/ui/cx';
import { formatCentavos, formatDateTime, formatDayOf, plural } from '../lib/format';
import { useNarrow } from '../lib/media';
import { methodText, officialReceiptText } from '../lib/payment';
import { PageHeader } from '../shell/PageHeader';

export const tenantReceiptLink = (p: Pick<Payment, 'billNumber' | 'transactionReference'>) =>
  `/payments/${encodeURIComponent(p.billNumber)}/receipts/${encodeURIComponent(p.transactionReference)}`;

const statementLink = (billNumber: string) => `/statements/${encodeURIComponent(billNumber)}`;
const fact = (recorded: boolean, text: string) => <span className={recorded ? undefined : 'text-ink-2'}>{text}</span>;

/** Newest first by the time received, then by the time recorded, both the server's. */
export function newestFirst(payments: Payment[]): Payment[] {
  return [...payments].sort((a, b) => Date.parse(b.paidAt) - Date.parse(a.paidAt) || Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function TenantPaymentsPage() {
  const q = useMyPayments();
  const list = newestFirst(q.data ?? []);
  const latest = list[0];
  const summary = latest
    ? `${plural(list.length, 'payment')} recorded on your bills. The latest is ${formatCentavos(latest.amountCentavos)}, received ${formatDayOf(latest.paidAt)}.`
    : undefined;
  return (
    <>
      <PageHeader title="Payments" summary={summary} />
      {q.isPending ? <Loading label="Loading payments" /> : null}
      {q.error ? <ProblemNotice problem={q.error as ApiProblem} /> : null}
      {q.data ? (
        <Panel flush>
          {list.length === 0 ? (
            <EmptyState title="No payments yet" body="Payments recorded on your bills appear here, each with a receipt you can print." />
          ) : (
            <PaymentRows payments={list} />
          )}
        </Panel>
      ) : null}
    </>
  );
}

function PaymentRows({ payments }: { payments: Payment[] }) {
  const narrow = useNarrow();
  if (narrow) {
    return (
      <RowList
        label="Your payments"
        items={payments.map(p => {
          const facts: [string, ReactNode][] = [
            ['Received', <span className="tabular-nums">{formatDateTime(p.paidAt)}</span>],
            ['Method', fact(p.paymentMethod !== null, methodText(p.paymentMethod))],
            ['OR number', fact(p.officialReceiptNumber !== null, officialReceiptText(p.officialReceiptNumber))],
            ['Bill', <Link to={statementLink(p.billNumber)} className="lt-link break-all">{p.billNumber}</Link>],
            ['Reference', <span className="break-all">{p.transactionReference}</span>],
          ];
          if (p.creditForwardedCentavos > 0) facts.push(['Credit', <span><Money centavos={p.creditForwardedCentavos} /> carried to the next bill</span>]);
          return {
            key: p.transactionReference,
            title: (
              <span className="flex items-baseline justify-between gap-12">
                <Money centavos={p.amountCentavos} />
                <Link to={tenantReceiptLink(p)} className="lt-link shrink-0 text-sm font-regular" aria-label={`Receipt for ${p.transactionReference}`}>
                  Receipt
                </Link>
              </span>
            ),
            facts,
          };
        })}
      />
    );
  }
  return (
    <Table caption="Your payments">
      <thead>
        <tr>
          <Th>Received</Th>
          <Th>Bill</Th>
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
              <span className="tabular-nums">{formatDateTime(p.paidAt)}</span>
              <span className="mt-2 block text-sm text-ink-2">Reference {p.transactionReference}</span>
            </Td>
            <Td className="whitespace-nowrap">
              <Link to={statementLink(p.billNumber)} className="lt-link">
                {p.billNumber}
              </Link>
            </Td>
            <Td className={cx('whitespace-nowrap', p.paymentMethod ? undefined : 'text-ink-2')}>{methodText(p.paymentMethod)}</Td>
            <Td className={cx('whitespace-nowrap', p.officialReceiptNumber ? 'tabular-nums' : 'text-ink-2')}>{officialReceiptText(p.officialReceiptNumber)}</Td>
            <Td numeric size="md" className="whitespace-nowrap">
              <Money centavos={p.amountCentavos} />
              {p.creditForwardedCentavos > 0 ? (
                <span className="mt-2 block text-sm text-ink-2">
                  <Money centavos={p.creditForwardedCentavos} /> carried to the next bill
                </span>
              ) : null}
            </Td>
            <Td className="text-right">
              <Link to={tenantReceiptLink(p)} className="lt-link whitespace-nowrap" aria-label={`Receipt for ${p.transactionReference}`}>
                Receipt
              </Link>
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
