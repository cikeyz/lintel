import type { QueryClient } from '@tanstack/react-query';

/** Money writes affect derived balances across bills of a stay and dashboard totals.
 * Invalidate whole families so filtered lists and later bills cannot keep old figures.
 * Active readers refetch before the dialog reports success; inactive ones refetch on return.
 */
export function refreshBilling(queryClient: QueryClient) {
  return Promise.all([
    'bill', 'bills', 'statement', 'statements', 'payments', 'credit-refunds',
    'tenancy', 'tenancies', 'stay-bills', 'deposit-settlements', 'dashboard',
  ].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
}
