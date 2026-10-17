// Screenshot fixture for the pending move-in checklist, on a DISPOSABLE
// database built from the four seeds after seed-accounts.ts, with the API
// running. Signed in as ui.landlord, it assigns T-0001 (whose stay
// TEN-1205-01 ended) to the vacant bed space U-1205-BR1-B2 through
// POST /v1/tenancies; lintel_tenancy_effects opens the pending move-in
// inspection INSP-IN-TEN-1205-07 in the same transaction. Nothing is written
// in SQL. Never run against a shared or graded database.
// Usage: LINTEL_UI_PASSWORD=... [LINTEL_API_URL=...] [APP_ORIGIN=...] app/node_modules/.bin/tsx web/e2e/seed-move-in.ts
import { signIn } from './api-session.ts';

const staff = await signIn('ui.landlord@example.test');
const res = await staff.post('/v1/tenancies', {
  tenancyCode: 'TEN-1205-07',
  tenantCode: 'T-0001',
  rateCode: 'RATE-U-1205-BR1-B2',
  space: { kind: 'bed', spaceCode: 'U-1205-BR1-B2' },
  moveIn: '2026-10-15',
  depositAmountCentavos: 500000,
  currency: 'PHP',
});
if (res.status !== 201 && !(res.status === 409 && (res.body as { code?: string })?.code === 'DUPLICATE_RESOURCE')) {
  throw new Error(`POST /v1/tenancies answered ${res.status} ${JSON.stringify(res.body)}`);
}
console.log(JSON.stringify({ fixture: 'INSP-IN-TEN-1205-07', ready: true }));
