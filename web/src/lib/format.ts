// Money in PHP with two decimals; dates and times in Asia/Manila.
const TZ = 'Asia/Manila';

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Integer centavos to a peso string, exact (no float division of the amount). */
export function formatCentavos(centavos: number): string {
  const negative = centavos < 0;
  const abs = Math.abs(centavos);
  const pesos = Math.trunc(abs / 100);
  const rest = abs % 100;
  const text = peso.format(pesos).replace(/\.00$/, `.${String(rest).padStart(2, '0')}`);
  return negative ? `-${text}` : text;
}

/** Peso input text ("1,250.50") to integer centavos, or null when not a valid amount. */
export function parsePesos(text: string): number | null {
  const clean = text.replace(/[₱,\s]/g, '');
  const m = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

const dateFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

/** A contract Date (YYYY-MM-DD) is a calendar day; render it without shifting zones. */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return dateFmt.format(new Date(Date.UTC(y, m - 1, d, 4)));
}

/** A contract DateTime (with offset) shown on the Asia/Manila clock. */
export function formatDateTime(isoDateTime: string): string {
  return dateTimeFmt.format(new Date(isoDateTime));
}

/** The Asia/Manila calendar day of a contract DateTime. */
export function formatDayOf(isoDateTime: string): string {
  return dateFmt.format(new Date(isoDateTime));
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** A readable issue month, never an inferred billing period. */
export function issuedMonth(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: TZ }).format(new Date(`${date}T04:00:00Z`));
}
