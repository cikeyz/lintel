import { Badge } from './ui';

/**
 * Derived bill status as the server states it (v_bill_paid). On a single bill
 * overdue is the one badge; in a list it is amber-ink text, so a page of
 * overdue rows does not turn into a column of chips.
 */
export function BillStatus({ value, plain = false }: { value: 'paid' | 'partial' | 'unpaid' | 'overdue'; plain?: boolean }) {
  if (value === 'overdue') return plain ? <span className="font-label text-amber-ink">Overdue</span> : <Badge>Overdue</Badge>;
  if (value === 'paid') return <span className="font-label text-sage-ink">Paid</span>;
  if (value === 'partial') return <span className="text-ink">Partly paid</span>;
  return <span className="text-ink">Unpaid</span>;
}
