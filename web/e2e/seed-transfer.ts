// Screenshot and a11y fixture for the ADR0037 transfer links, on a DISPOSABLE
// database built from the four seeds after seed-accounts.ts, with the API
// running. The 004_transfer seed records its move as move_out/assign
// (ADR0025 D17), so no seeded stay carries a transfer pair; this fixture
// posts a real one. Signed in as ui.landlord, through the routes only:
// it adds room U-2104-BR2 (one bed, U-2104-BR2-B1) to unit U-2104 and a rate
// for the bed, then transfers TEN-EXTRA-20 (T-0020, bed U-2104-BR1-B2) to it
// on 2026-10-10 as TEN-EXTRA-20-T with POST /v1/tenancies/{id}/transfer on
// cycle CYC-2026-09. The route writes the paired transfer_out and transfer_in
// history rows, the move-out inspection and the final bill header in one
// transaction, so GET /v1/tenancies names TEN-EXTRA-20-T as the stay
// TEN-EXTRA-20 was transferred to and the reverse. Nothing is written in SQL.
// A rerun accepts the 409 DUPLICATE_RESOURCE of each write.
// Never run against a shared or graded database.
// Usage: LINTEL_UI_PASSWORD=... [LINTEL_API_URL=...] [APP_ORIGIN=...] app/node_modules/.bin/tsx web/e2e/seed-transfer.ts
import { signIn } from './api-session.ts';

const staff = await signIn('ui.landlord@example.test');

async function write(path: string, body: unknown): Promise<void> {
  const res = await staff.post(path, body);
  if (res.status === 201) return;
  if (res.status === 409 && (res.body as { code?: string })?.code === 'DUPLICATE_RESOURCE') return;
  throw new Error(`POST ${path} answered ${res.status} ${JSON.stringify(res.body)}`);
}

await write('/v1/units/U-2104/rooms', { roomCode: 'U-2104-BR2', roomLabel: 'BR2', roomKind: 'bedroom', capacity: 1, hasAc: false });
await write('/v1/rooms/U-2104-BR2/bed-spaces', { spaceCode: 'U-2104-BR2-B1', spaceLabel: 'B1' });
await write('/v1/rental-rates', { rateCode: 'RATE-U-2104-BR2-B1', propertyCode: 'PROP-001', space: { kind: 'bed', spaceCode: 'U-2104-BR2-B1' }, monthlyRentCentavos: 450000, currency: 'PHP' });

const stay = (await staff.get('/v1/tenancies/TEN-EXTRA-20')) as { status: string; transferredToTenancyCode: string | null };
if (stay.transferredToTenancyCode !== 'TEN-EXTRA-20-T') {
  await write('/v1/tenancies/TEN-EXTRA-20/transfer', {
    tenancyCode: 'TEN-EXTRA-20-T',
    rateCode: 'RATE-U-2104-BR2-B1',
    space: { kind: 'bed', spaceCode: 'U-2104-BR2-B1' },
    transferDate: '2026-10-10',
    expectedMoveOut: null,
    depositAmountCentavos: 0,
    currency: 'PHP',
    billingCycleCode: 'CYC-2026-09',
  });
}

const from = (await staff.get('/v1/tenancies/TEN-EXTRA-20')) as { status: string; transferredToTenancyCode: string | null };
const to = (await staff.get('/v1/tenancies/TEN-EXTRA-20-T')) as { status: string; transferredFromTenancyCode: string | null };
if (from.transferredToTenancyCode !== 'TEN-EXTRA-20-T' || to.transferredFromTenancyCode !== 'TEN-EXTRA-20') {
  throw new Error(`transfer pair not linked: ${JSON.stringify({ from, to })}`);
}
console.log(JSON.stringify({ fixture: 'TEN-EXTRA-20-T', ready: true, from: from.status, to: to.status }));
