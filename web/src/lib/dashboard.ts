/** The day before an exclusive period end (BR-BILL-08: period_end is exclusive), for the period label only. */
export function lastDayOf(periodEnd: string): string {
  const [y, m, d] = periodEnd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}
