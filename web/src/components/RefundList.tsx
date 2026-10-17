import type { CreditRefund } from '../api/types';
import { formatDateTime } from '../lib/format';
import { Money } from './ui';

/**
 * The credit refunds of a tenant's stay (contract 1.5.0, ADR0022), owed and
 * paid, in the server's creation order. A paid refund keeps its payout date
 * and the transfer reference, so the tenant can match it to the money
 * received; an owed one says it is not paid out yet. showStay names the stay
 * when refunds of more than one stay share a list.
 */
export function RefundList({ refunds, caption, showStay = false }: { refunds: CreditRefund[]; caption: string; showStay?: boolean }) {
  return (
    <ul aria-label={caption} className="divide-y divide-concrete">
      {refunds.map(r => (
        <li key={r.refundCode} className="flex items-start justify-between gap-16 py-8">
          <span className="min-w-0 text-md">
            {r.status === 'paid' && r.paidAt ? (
              <>
                Paid to you on <span className="whitespace-nowrap tabular-nums">{formatDateTime(r.paidAt)}</span>
                <span className="mt-2 block text-sm text-ink-2">
                  Reference <span className="whitespace-nowrap">{r.transactionReference}</span>
                </span>
              </>
            ) : (
              <>
                Owed to you
                <span className="mt-2 block text-sm text-ink-2">Not paid out yet</span>
              </>
            )}
            {showStay ? <span className="mt-2 block text-sm text-ink-2">Stay {r.tenancyCode}</span> : null}
          </span>
          <span className="shrink-0 text-md tabular-nums">
            <Money centavos={r.amountCentavos} />
          </span>
        </li>
      ))}
    </ul>
  );
}
