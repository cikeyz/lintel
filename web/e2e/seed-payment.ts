// Screenshot fixture for the payment receipt, on a DISPOSABLE database built
// from the four seeds after seed-accounts.ts, with the API running. Signed in
// as ui.landlord, it records one synthetic payment OR-UI-0001 of PHP 3,000.00
// on BILL-TEN-1205-04 through POST /v1/payments, paid in cash with OR number
// 0001234 (contract 1.9.0, ADR0029; the leading zeros are kept). Nothing is
// written in SQL.
// Never run against a shared or graded database.
// Usage: LINTEL_UI_PASSWORD=... [LINTEL_API_URL=...] [APP_ORIGIN=...] app/node_modules/.bin/tsx web/e2e/seed-payment.ts
import { signIn } from './api-session.ts';

const staff = await signIn('ui.landlord@example.test');
const res = await staff.post('/v1/payments', {
  billNumber: 'BILL-TEN-1205-04',
  transactionReference: 'OR-UI-0001',
  amountCentavos: 300000,
  currency: 'PHP',
  paymentMethod: 'cash',
  officialReceiptNumber: '0001234',
});
if (res.status !== 201 && !(res.status === 409 && (res.body as { code?: string })?.code === 'DUPLICATE_RESOURCE')) {
  throw new Error(`POST /v1/payments answered ${res.status} ${JSON.stringify(res.body)}`);
}
console.log(JSON.stringify({ fixture: 'OR-UI-0001', ready: true }));
