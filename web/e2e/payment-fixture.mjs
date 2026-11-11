/** Select an active stay whose other bills cannot consume this test's new credit. */
export function selectCreditBill(bills, stays) {
  const active = new Set(stays.filter(stay => stay.status === 'active').map(stay => stay.tenancyCode));
  const eligible = bills.filter(bill => bill.kind === 'regular' && bill.balanceCentavos >= 0 && active.has(bill.tenancyCode)
    && bills.every(other => other.billNumber === bill.billNumber || other.tenancyCode !== bill.tenancyCode || other.balanceCentavos <= 0));
  return eligible.find(bill => bill.balanceCentavos > 0) ?? eligible[0];
}
