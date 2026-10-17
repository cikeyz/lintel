import { Badge } from './ui';

/** Derived bill status as the server states it (v_bill_paid); overdue is the one badge. */
export function BillStatus({ value }: { value: 'paid' | 'partial' | 'unpaid' | 'overdue' }) {
  if (value === 'overdue') return <Badge>Overdue</Badge>;
  if (value === 'paid') return <span className="font-label text-sage-ink">Paid</span>;
  if (value === 'partial') return <span className="text-ink">Partly paid</span>;
  return <span className="text-ink">Unpaid</span>;
}
