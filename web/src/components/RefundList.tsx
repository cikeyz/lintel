import type { CreditRefund } from '../api/types';
import { formatDayOf } from '../lib/format';
import { Money, Table, Td, Th } from './ui';

/** What a tenant reads about one refund: paid on a day with the transfer reference, or owed. */
export function refundState(r: CreditRefund): { label: string; hint: string } {
  return r.status === 'paid' && r.paidAt
    ? { label: `Paid ${formatDayOf(r.paidAt)}`, hint: r.transactionReference ?? '' }
    : { label: 'Owed to you', hint: 'Not paid out yet' };
}

/** The second line: a payout reference stays whole on its own line; an owed refund says it is not paid out. */
function RefundHint({ paid, hint }: { paid: boolean; hint: string }) {
  return (
    <span className="mt-2 block text-sm text-ink-2">
      {paid ? (
        <>
          Reference <span className="whitespace-nowrap">{hint}</span>
        </>
      ) : (
        hint
      )}
    </span>
  );
}

/**
 * The credit refunds of a tenant's stay (contract 1.5.0, ADR0022), owed and
 * paid, in the server's creation order, for the narrow statement column. A
 * paid refund keeps its payout day and the transfer reference, so the tenant
 * can match it to the money received.
 */
export function RefundList({ refunds, caption }: { refunds: CreditRefund[]; caption: string }) {
  return (
    <ul aria-label={caption} className="divide-y divide-concrete">
      {refunds.map(r => {
        const { label, hint } = refundState(r);
        return (
          <li key={r.refundCode} className="flex items-start justify-between gap-16 py-8">
            <span className="min-w-0 text-md">
              <span className="whitespace-nowrap">{label}</span>
              <RefundHint paid={r.status === 'paid'} hint={hint} />
            </span>
            <Money centavos={r.amountCentavos} className="shrink-0 text-md" />
          </li>
        );
      })}
    </ul>
  );
}

/** The same refunds as a table, for the statements page; the stay is named only when several stays share it. */
export function RefundTable({ refunds, caption, showStay = false }: { refunds: CreditRefund[]; caption: string; showStay?: boolean }) {
  return (
    <Table caption={caption}>
      <thead>
        <tr>
          <Th>Refund</Th>
          {showStay ? <Th className="hidden md:table-cell">Stay</Th> : null}
          <Th numeric className="w-[136px]">
            Amount
          </Th>
        </tr>
      </thead>
      <tbody>
        {refunds.map(r => {
          const { label, hint } = refundState(r);
          return (
            <tr key={r.refundCode}>
              <Td size="md">
                <span className="whitespace-nowrap">{label}</span>
                <RefundHint paid={r.status === 'paid'} hint={hint} />
                {showStay ? <span className="mt-2 block text-sm text-ink-2 md:hidden">Stay {r.tenancyCode}</span> : null}
              </Td>
              {showStay ? (
                <Td size="md" className="hidden align-top md:table-cell">
                  {r.tenancyCode}
                </Td>
              ) : null}
              <Td numeric size="md" className="align-top">
                <Money centavos={r.amountCentavos} />
              </Td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}
