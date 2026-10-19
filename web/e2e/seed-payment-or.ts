// Screenshot fixture for the ADR0029 payment screens (contract 1.9.0), on a
// DISPOSABLE database built from the four seeds after seed-accounts.ts and
// seed-payment.ts, with the API running. It adds two synthetic payments on
// BILL-TEN-1205-04 so the payment list and the receipt show every case:
// - OR-UI-0002, PHP 1,000.00 by GCash with no OR number, through POST /v1/payments;
// - OR-UI-LEGACY, PHP 500.00 inserted in SQL with no OR number and no method,
//   the shape of a payment recorded before migration 019 (ADR0029 D10). The
//   route always writes a method, so this row can only come from SQL.
// Never run against a shared or graded database.
// Usage: DATABASE_URL=... LINTEL_UI_PASSWORD=... [LINTEL_API_URL=...] [APP_ORIGIN=...] app/node_modules/.bin/tsx web/e2e/seed-payment-or.ts
import pg from '../../app/node_modules/pg/lib/index.js';
import { signIn } from './api-session.ts';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');

const staff = await signIn('ui.landlord@example.test');
const res = await staff.post('/v1/payments', {
  billNumber: 'BILL-TEN-1205-04',
  transactionReference: 'OR-UI-0002',
  amountCentavos: 100000,
  currency: 'PHP',
  paymentMethod: 'gcash',
});
if (res.status !== 201 && !(res.status === 409 && (res.body as { code?: string })?.code === 'DUPLICATE_RESOURCE')) {
  throw new Error(`POST /v1/payments answered ${res.status} ${JSON.stringify(res.body)}`);
}

const pool = new pg.Pool({ connectionString: url, max: 1 });
await pool.query(
  `INSERT INTO payment (bill_id, amount, transaction_reference, paid_at)
   SELECT bill_id, 500.00, 'OR-UI-LEGACY', TIMESTAMPTZ '2026-10-02 09:15:00+08'
   FROM bill WHERE bill_number = 'BILL-TEN-1205-04'
   ON CONFLICT (transaction_reference) DO NOTHING`,
);
await pool.end();
console.log(JSON.stringify({ fixture: ['OR-UI-0002', 'OR-UI-LEGACY'], ready: true }));
