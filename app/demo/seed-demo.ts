// Demo seed (ADR0026 D5): a clearly fictional Metro Manila shared-condo
// dataset for demonstrations, loaded into an EMPTY, freshly migrated database.
// It is not a graded fixture: the golden numbers live in db/seeds/001-004 and
// are never loaded together with this dataset.
//
// Every write goes through the real application routes (createApp in this
// process, the same guards, Zod bodies, scope, audit, idempotency and database
// triggers as a browser request), signed in as the demo staff accounts. Direct
// SQL is used only where no route exists yet, and it runs as the same
// lintel_app role the application uses, so every trigger and privilege holds:
//   1. the first admin account (no route can create the first user);
//   2. the billing run of each cycle (POST /v1/billing/runs is not built):
//      equal and room-based shares by Largest Remainder (BR-UTIL-05/08/09),
//      one regular bill per stay with its pinned rent and utility lines, then
//      the cycle is posted (guard_cycle checks zero variance per charge);
//   3. maintenance schedules and tasks (their write routes are not built).
// The rate limiter of this offline loader runs on a clock that advances one
// minute per request, so the per-minute write buckets (NFR-SEC-005), which
// protect the serving process, never pace the load. Nothing else is bypassed.
//
// Usage (from app/): DATABASE_URL=... [LINTEL_DEMO_PASSWORD=...] npm run seed:demo
// The database must be migrated (python db/cli.py migrate) and hold no demo
// data; a database that already has the demo properties is left untouched.
import { randomBytes, randomUUID } from 'node:crypto';
import { createApp } from '../core/app.ts';
import type { AppConfig } from '../core/config.ts';
import { createDatabase } from '../core/db.ts';
import { hashPassword } from '../core/password.ts';
import { RateLimiter } from '../core/rate-limit.ts';

/** Demo-only password shared by every demo account; documented in README.md. Never reuse it anywhere real. */
export const DEFAULT_DEMO_PASSWORD = 'Lintel-Demo-Only-2026';
const ORIGIN = 'http://127.0.0.1:3000';
const PHP = 'PHP' as const;
const c = (pesos: number) => Math.round(pesos * 100);

// ---------------------------------------------------------------- dataset
// Names, streets, emails (example.test, RFC 2606) and phones (+63 900 000 ...)
// are invented. "Halimbawa", "Kunwari" and "Sample" read as "example",
// "pretend" and "sample" to a Filipino reader on purpose.

const PROPERTIES = [
  { code: 'PROP-DEMO-SMP', name: 'Halimbawa Residences Sampaloc (demo)', address: '88 Halimbawa Street (fictional), Sampaloc', city: 'Manila', short: 'SMP' },
  { code: 'PROP-DEMO-KTP', name: 'Kunwari Tower Katipunan (demo)', address: '1 Kunwari Avenue (fictional), Loyola Heights', city: 'Quezon City', short: 'KTP' },
] as const;

interface RoomDef { code: string; label: string; kind: 'bedroom' | 'studio'; capacity: number; ac: boolean; rentPesos: number }
interface UnitDef { property: string; code: string; rooms: RoomDef[] }

const UNITS: UnitDef[] = [
  { property: 'PROP-DEMO-SMP', code: 'U-SMP-0801', rooms: [
    { code: 'U-SMP-0801-BR1', label: 'Bedroom 1 (4-share, AC)', kind: 'bedroom', capacity: 4, ac: true, rentPesos: 4500 },
    { code: 'U-SMP-0801-BR2', label: 'Bedroom 2 (2-share, AC)', kind: 'bedroom', capacity: 2, ac: true, rentPesos: 6000 },
    { code: 'U-SMP-0801-BR3', label: 'Bedroom 3 (solo, fan)', kind: 'bedroom', capacity: 1, ac: false, rentPesos: 6500 },
  ] },
  { property: 'PROP-DEMO-SMP', code: 'U-SMP-0802', rooms: [
    { code: 'U-SMP-0802-BR1', label: 'Bedroom 1 (2-share, fan)', kind: 'bedroom', capacity: 2, ac: false, rentPesos: 5500 },
    { code: 'U-SMP-0802-BR2', label: 'Bedroom 2 (2-share, fan)', kind: 'bedroom', capacity: 2, ac: false, rentPesos: 5500 },
  ] },
  { property: 'PROP-DEMO-KTP', code: 'U-KTP-1503', rooms: [
    { code: 'U-KTP-1503-BR1', label: 'Bedroom 1 (2-share, AC)', kind: 'bedroom', capacity: 2, ac: true, rentPesos: 7000 },
    { code: 'U-KTP-1503-BR2', label: 'Bedroom 2 (2-share, AC)', kind: 'bedroom', capacity: 2, ac: true, rentPesos: 7000 },
  ] },
  { property: 'PROP-DEMO-KTP', code: 'U-KTP-1504', rooms: [
    { code: 'U-KTP-1504-STUDIO', label: 'Studio (solo, AC)', kind: 'studio', capacity: 1, ac: true, rentPesos: 9500 },
  ] },
];

interface TenantDef { n: number; name: string; property: string; bed: string; moveIn: string }
const TENANTS: TenantDef[] = [
  { n: 1, name: 'Andres Halimbawa', property: 'PROP-DEMO-SMP', bed: 'U-SMP-0801-BR1-B1', moveIn: '2026-07-01' },
  { n: 2, name: 'Bea Kunwari', property: 'PROP-DEMO-SMP', bed: 'U-SMP-0801-BR1-B2', moveIn: '2026-07-01' },
  { n: 3, name: 'Carlo Sample', property: 'PROP-DEMO-SMP', bed: 'U-SMP-0801-BR1-B3', moveIn: '2026-07-01' },
  { n: 4, name: 'Dina Halimbawa', property: 'PROP-DEMO-SMP', bed: 'U-SMP-0801-BR1-B4', moveIn: '2026-07-01' },
  { n: 5, name: 'Enzo Kunwari', property: 'PROP-DEMO-SMP', bed: 'U-SMP-0801-BR2-B1', moveIn: '2026-07-01' },
  { n: 6, name: 'Faye Sample', property: 'PROP-DEMO-SMP', bed: 'U-SMP-0801-BR2-B2', moveIn: '2026-07-01' },
  { n: 7, name: 'Gino Halimbawa', property: 'PROP-DEMO-SMP', bed: 'U-SMP-0801-BR3-B1', moveIn: '2026-07-01' },
  { n: 8, name: 'Hana Kunwari', property: 'PROP-DEMO-SMP', bed: 'U-SMP-0802-BR1-B1', moveIn: '2026-07-01' },
  { n: 9, name: 'Isko Sample', property: 'PROP-DEMO-KTP', bed: 'U-KTP-1503-BR1-B1', moveIn: '2026-07-01' },
  { n: 10, name: 'Jopet Halimbawa', property: 'PROP-DEMO-KTP', bed: 'U-KTP-1503-BR1-B2', moveIn: '2026-07-01' },
  { n: 11, name: 'Kaye Kunwari', property: 'PROP-DEMO-KTP', bed: 'U-KTP-1503-BR2-B1', moveIn: '2026-07-01' },
  { n: 12, name: 'Lito Sample', property: 'PROP-DEMO-KTP', bed: 'U-KTP-1504-STUDIO-B1', moveIn: '2026-08-01' },
];
const pad = (n: number) => String(n).padStart(2, '0');
const tenantCode = (n: number) => `T-DEMO-${pad(n)}`;
const tenancyCode = (n: number) => `TEN-DEMO-${pad(n)}`;
const tenantEmail = (t: TenantDef) => `${t.name.toLowerCase().replace(/ /g, '.')}@example.test`;

export const ACCOUNTS = {
  admin: 'demo.admin@example.test',
  landlord: 'demo.landlord@example.test',
  staff: 'demo.staff@example.test',
  tenants: { 1: 'demo.tenant01@example.test', 5: 'demo.tenant05@example.test', 10: 'demo.tenant10@example.test' } as Record<number, string>,
};

const MONTHS = [
  { key: '2026-07', start: '2026-07-01', end: '2026-08-01', billing: '2026-08-01', due: '2026-08-05' },
  { key: '2026-08', start: '2026-08-01', end: '2026-09-01', billing: '2026-09-01', due: '2026-09-05' },
  { key: '2026-09', start: '2026-09-01', end: '2026-10-01', billing: '2026-10-01', due: '2026-10-05' },
] as const;
const cycleCode = (short: string, month: string) => `CYC-${short}-${month}`;

/** Utility charges in pesos for July, August and September; null where the scope had no occupant. */
const CHARGES: { unit: string; room?: string; type: 'electricity' | 'water' | 'internet' | 'aircon'; tag: string; description: string; pesos: (number | null)[] }[] = [
  { unit: 'U-SMP-0801', type: 'electricity', tag: 'EL', description: 'Common-area and unit electricity (Meralco-style meter, demo)', pesos: [3850.40, 4120.75, 3986.10] },
  { unit: 'U-SMP-0801', type: 'water', tag: 'WA', description: 'Unit water (demo)', pesos: [1120.00, 1185.50, 1098.00] },
  { unit: 'U-SMP-0801', type: 'internet', tag: 'NET', description: 'Fiber internet 300 Mbps plan (demo)', pesos: [1699.00, 1699.00, 1699.00] },
  { unit: 'U-SMP-0801', room: 'U-SMP-0801-BR1', type: 'aircon', tag: 'AC-BR1', description: 'Bedroom 1 aircon sub-meter (demo)', pesos: [2960.30, 3215.80, 3040.25] },
  { unit: 'U-SMP-0801', room: 'U-SMP-0801-BR2', type: 'aircon', tag: 'AC-BR2', description: 'Bedroom 2 aircon sub-meter (demo)', pesos: [1840.60, 1990.15, 1902.70] },
  { unit: 'U-SMP-0802', type: 'electricity', tag: 'EL', description: 'Unit electricity (demo)', pesos: [1450.20, 1532.85, 1488.00] },
  { unit: 'U-SMP-0802', type: 'water', tag: 'WA', description: 'Unit water (demo)', pesos: [380.00, 395.50, 372.00] },
  { unit: 'U-SMP-0802', type: 'internet', tag: 'NET', description: 'Fiber internet 100 Mbps plan (demo)', pesos: [1299.00, 1299.00, 1299.00] },
  { unit: 'U-KTP-1503', type: 'electricity', tag: 'EL', description: 'Unit electricity (demo)', pesos: [2780.55, 2945.10, 2860.35] },
  { unit: 'U-KTP-1503', type: 'water', tag: 'WA', description: 'Unit water (demo)', pesos: [690.00, 712.25, 705.80] },
  { unit: 'U-KTP-1503', type: 'internet', tag: 'NET', description: 'Fiber internet 500 Mbps plan (demo)', pesos: [1899.00, 1899.00, 1899.00] },
  { unit: 'U-KTP-1503', room: 'U-KTP-1503-BR1', type: 'aircon', tag: 'AC-BR1', description: 'Bedroom 1 aircon sub-meter (demo)', pesos: [2150.40, 2310.90, 2236.15] },
  { unit: 'U-KTP-1503', room: 'U-KTP-1503-BR2', type: 'aircon', tag: 'AC-BR2', description: 'Bedroom 2 aircon sub-meter (demo)', pesos: [1320.75, 1405.20, 1388.60] },
  { unit: 'U-KTP-1504', type: 'electricity', tag: 'EL', description: 'Studio electricity (demo)', pesos: [null, 1640.30, 1585.95] },
  { unit: 'U-KTP-1504', type: 'water', tag: 'WA', description: 'Studio water (demo)', pesos: [null, 310.00, 298.50] },
  { unit: 'U-KTP-1504', type: 'internet', tag: 'NET', description: 'Fiber internet 100 Mbps plan (demo)', pesos: [null, 1299.00, 1299.00] },
  { unit: 'U-KTP-1504', room: 'U-KTP-1504-STUDIO', type: 'aircon', tag: 'AC-STUDIO', description: 'Studio aircon sub-meter (demo)', pesos: [null, 1180.45, 1125.70] },
];

// ---------------------------------------------------------------- plumbing

interface Problemish { status: number; body: unknown }
class SeedError extends Error {}

function propertyOf(unitCode: string): (typeof PROPERTIES)[number] {
  const unit = UNITS.find(u => u.code === unitCode);
  const prop = PROPERTIES.find(p => p.code === unit?.property);
  if (!prop) throw new SeedError(`unknown unit ${unitCode}`);
  return prop;
}
function roomOf(bed: string): RoomDef {
  for (const u of UNITS) for (const r of u.rooms) if (bed.startsWith(`${r.code}-B`)) return r;
  throw new SeedError(`unknown bed ${bed}`);
}
function unitOf(code: string): UnitDef {
  const u = UNITS.find(x => code === x.code || code.startsWith(`${x.code}-`));
  if (!u) throw new SeedError(`unknown space ${code}`);
  return u;
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new SeedError('DATABASE_URL is required (the migrated, empty demo database)');
  const password = process.env.LINTEL_DEMO_PASSWORD || DEFAULT_DEMO_PASSWORD;
  if (password.length < 12) throw new SeedError('LINTEL_DEMO_PASSWORD must be at least 12 characters');

  // Same role as the application: every pooled connection assumes lintel_app.
  const database = createDatabase(url, 4);
  const sql = database.pool;
  try {
    const seeded = await sql.query(`SELECT 1 FROM property WHERE property_code=$1`, [PROPERTIES[0].code]);
    if (seeded.rows.length) {
      console.log(JSON.stringify({ seed: 'demo', skipped: true, reason: 'demo properties already present' }));
      return;
    }
    const tables = await sql.query(`SELECT count(*)::int AS n FROM property`);
    if (tables.rows[0].n !== 0) throw new SeedError('The demo seed needs a database with no properties (load it on a fresh migrate, never on the graded fixtures)');

    let tick = Date.now();
    const config: AppConfig = {
      databaseUrl: url, sessionSecret: randomBytes(32), ipHashSalt: randomBytes(16).toString('hex'),
      appPort: 3000, appOrigin: ORIGIN, production: false,
    };
    const app = createApp({ config, database, limiter: new RateLimiter(() => (tick += 61_000)), clientIp: () => '127.0.0.1' });

    // 1. Bootstrap admin (SQL: no route creates the first account).
    const hash = await hashPassword(password);
    await sql.query(
      `INSERT INTO app_user(id,email,password_hash,role,status) VALUES($1,$2,$3,'admin','active')`,
      [randomUUID(), ACCOUNTS.admin, hash],
    );

    async function session(email: string) {
      let cookie = '';
      const keep = (res: Response) => {
        for (const set of res.headers.getSetCookie()) cookie = set.split(';')[0];
      };
      const login = await app.request('/v1/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN }, body: JSON.stringify({ email, password }),
      });
      if (login.status !== 200) throw new SeedError(`sign-in as ${email} answered ${login.status} ${await login.text()}`);
      keep(login);
      let csrf = '';
      const get = async (path: string): Promise<any> => {
        const res = await app.request(path, { headers: { Cookie: cookie, Origin: ORIGIN } });
        keep(res);
        const text = await res.text();
        if (res.status !== 200) throw new SeedError(`GET ${path} as ${email} answered ${res.status} ${text}`);
        return JSON.parse(text);
      };
      csrf = (await get('/v1/auth/me')).csrfToken;
      const send = async (method: string, path: string, body: unknown, expect: number[] = [200, 201]): Promise<any> => {
        const res = await app.request(path, {
          method,
          headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: ORIGIN, 'X-CSRF-Token': csrf, 'Idempotency-Key': randomUUID() },
          body: JSON.stringify(body),
        });
        const rotated = res.headers.getSetCookie().length > 0;
        keep(res);
        const text = await res.text();
        if (!expect.includes(res.status)) {
          const failure: Problemish = { status: res.status, body: text };
          throw new SeedError(`${method} ${path} as ${email} answered ${failure.status} ${failure.body}`);
        }
        if (rotated) csrf = (await get('/v1/auth/me')).csrfToken;
        return text ? JSON.parse(text) : null;
      };
      return { get, post: (path: string, body: unknown, expect?: number[]) => send('POST', path, body, expect) };
    }

    const admin = await session(ACCOUNTS.admin);

    // 2. Properties, accounts and grants (admin routes).
    for (const p of PROPERTIES) {
      await admin.post('/v1/properties', { propertyCode: p.code, propertyName: p.name, addressLine: p.address, city: p.city });
    }
    const userIds: Record<string, string> = {};
    for (const [email, role] of [[ACCOUNTS.landlord, 'landlord'], [ACCOUNTS.staff, 'landlord']] as const) {
      userIds[email] = (await admin.post('/v1/auth/users', { email, password, role })).resultId;
    }
    for (const p of PROPERTIES) await admin.post(`/v1/auth/users/${userIds[ACCOUNTS.landlord]}/property-grants`, { propertyCode: p.code });
    await admin.post(`/v1/auth/users/${userIds[ACCOUNTS.staff]}/property-grants`, { propertyCode: 'PROP-DEMO-SMP' });
    for (const [code, name, description] of [
      ['CAT-FURNITURE', 'furniture', 'Beds, cabinets, tables and chairs'],
      ['CAT-AIRCON', 'aircon', 'Aircon units and their sub-meters'],
      ['CAT-APPLIANCE', 'appliance', 'Refrigerators and other shared appliances'],
      ['CAT-PLUMBING', 'plumbing', 'Sinks, faucets, showers and drains'],
      ['CAT-ELECTRICAL', 'electrical', 'Lights, outlets and breakers'],
    ] as const) {
      await admin.post('/v1/issue-categories', { categoryCode: code, name, description });
    }

    const landlord = await session(ACCOUNTS.landlord);
    const staff = await session(ACCOUNTS.staff);
    /** Sampaloc work is done by the property staff account, Katipunan work by the landlord. */
    const staffFor = (propertyCode: string) => (propertyCode === 'PROP-DEMO-SMP' ? staff : landlord);

    // 3. Spaces, rates, rules and assets (Ledger and Upkeep routes).
    for (const u of UNITS) {
      const who = staffFor(u.property);
      const prop = PROPERTIES.find(p => p.code === u.property)!;
      await who.post(`/v1/properties/${u.property}/units`, { unitCode: u.code });
      await who.post('/v1/assets', { assetCode: `ASSET-${u.code}-REF`, unitCode: u.code, assetType: 'refrigerator', description: 'Shared refrigerator (demo)', installedAt: '2026-06-15' });
      for (const r of u.rooms) {
        await who.post(`/v1/units/${u.code}/rooms`, { roomCode: r.code, roomLabel: r.label, roomKind: r.kind, capacity: r.capacity, hasAc: r.ac });
        if (r.ac) {
          await who.post('/v1/assets', { assetCode: `ASSET-${r.code}-AC`, unitCode: u.code, roomCode: r.code, assetType: 'aircon', description: 'Inverter aircon (demo)', installedAt: '2026-06-15' });
        }
        for (let b = 1; b <= r.capacity; b += 1) {
          const space = `${r.code}-B${b}`;
          await who.post(`/v1/rooms/${r.code}/bed-spaces`, { spaceCode: space, spaceLabel: `Bed ${b}` });
          await who.post('/v1/rental-rates', { rateCode: `RATE-${space}`, propertyCode: prop.code, space: { kind: 'bed', spaceCode: space }, monthlyRentCentavos: c(r.rentPesos), currency: PHP });
          await who.post('/v1/assets', { assetCode: `ASSET-${space}`, unitCode: u.code, roomCode: r.code, spaceCode: space, assetType: 'bed', description: 'Single bed frame and mattress (demo)', installedAt: '2026-06-15' });
        }
      }
    }
    for (const p of PROPERTIES) {
      const who = staffFor(p.code);
      await who.post('/v1/allocation-rules', { ruleCode: `RULE-${p.short}-UNIT-EQUAL`, ruleName: 'Unit utilities split equally among occupants', propertyCode: p.code, scope: 'unit', method: 'equal', params: {} });
      await who.post('/v1/allocation-rules', { ruleCode: `RULE-${p.short}-ROOM-BASED`, ruleName: 'Room aircon split among the room occupants', propertyCode: p.code, scope: 'room', method: 'room_based', params: {} });
    }

    // 4. Tenants, stays, deposits and move-in inspections.
    for (const t of TENANTS) {
      const who = staffFor(t.property);
      const room = roomOf(t.bed);
      await who.post('/v1/tenants', {
        tenantCode: tenantCode(t.n), registrationPropertyCode: t.property, fullName: t.name,
        contactPhone: `+63 900 000 01${pad(t.n)}`, contactEmail: tenantEmail(t),
      });
      // RA 9653 Sec. 7: the deposit is at most two months; the demo holds one month.
      await who.post('/v1/tenancies', {
        tenancyCode: tenancyCode(t.n), tenantCode: tenantCode(t.n), rateCode: `RATE-${t.bed}`, space: { kind: 'bed', spaceCode: t.bed },
        moveIn: t.moveIn, depositAmountCentavos: c(room.rentPesos), currency: PHP,
      });
      await who.post(`/v1/tenancies/${tenancyCode(t.n)}/deposit-settlements`, { kind: 'deposit_hold', amountCentavos: c(room.rentPesos), currency: PHP });
    }
    for (const [n, email] of Object.entries(ACCOUNTS.tenants)) {
      await admin.post('/v1/auth/users', { email, password, role: 'tenant', tenantCode: tenantCode(Number(n)) });
    }

    /** Assets an inspection of a bed stay must cover: the unit's shared assets, the room's and the bed's own. */
    function applicableAssets(bed: string): string[] {
      const room = roomOf(bed);
      const unit = unitOf(bed);
      return [`ASSET-${unit.code}-REF`, ...(room.ac ? [`ASSET-${room.code}-AC`] : []), `ASSET-${bed}`];
    }
    async function perform(who: Awaited<ReturnType<typeof session>>, inspectionCode: string, bed: string, states: Record<string, [string, string?]> = {}) {
      const codes: string[] = [];
      for (const asset of applicableAssets(bed)) {
        const [state, notes] = states[asset] ?? ['good'];
        const conditionCode = `COND-${inspectionCode}-${asset}`;
        await who.post('/v1/condition-records', { conditionCode, assetCode: asset, inspectionCode, conditionState: state, ...(notes ? { notes } : {}) });
        codes.push(conditionCode);
      }
      await who.post(`/v1/inspections/${inspectionCode}/complete`, { conditionCodes: codes });
    }
    for (const t of TENANTS) await perform(staffFor(t.property), `INSP-IN-${tenancyCode(t.n)}`, t.bed);

    // 5. Three billing cycles per property: cycle and charges through the API,
    // the run (allocations, bills, lines, posting) in SQL as lintel_app.
    let reference = 0;
    const nextRef = (channel: string) => `DEMO-${channel}-${String((reference += 1)).padStart(4, '0')}`;
    async function due(who: Awaited<ReturnType<typeof session>>, billNumber: string): Promise<number> {
      return (await who.get(`/v1/bills/${billNumber}`)).balanceCentavos as number;
    }
    const billNumber = (month: string, n: number) => `BILL-${month}-${tenancyCode(n)}`;

    for (const [mi, m] of MONTHS.entries()) {
      for (const p of PROPERTIES) {
        const who = staffFor(p.code);
        const cycle = cycleCode(p.short, m.key);
        await who.post('/v1/billing/cycles', { cycleCode: cycle, propertyCode: p.code, periodStart: m.start, periodEnd: m.end, billingDate: m.billing, dueDate: m.due });
        for (const ch of CHARGES.filter(x => propertyOf(x.unit).code === p.code)) {
          const pesos = ch.pesos[mi];
          if (pesos === null) continue;
          const target = ch.room ? { scope: 'room', unitCode: ch.unit, roomCode: ch.room } : { scope: 'unit', unitCode: ch.unit };
          await who.post('/v1/utility-charges', {
            chargeCode: `CHG-${m.key}-${ch.unit}-${ch.tag}`, billingCycleCode: cycle, target, utilityType: ch.type,
            description: ch.description, amountCentavos: c(pesos), currency: PHP,
          });
        }
        await billingRun(cycle, m.key);
      }

      // Payments for the month (POST /v1/payments; credit forward is the migration 015 trigger).
      for (const t of TENANTS) {
        if (t.moveIn >= m.end) continue;
        const who = staffFor(t.property);
        const bill = billNumber(m.key, t.n);
        const owed = await due(who, bill);
        let plan: number[] = [owed];
        if (m.key === '2026-07' && t.n === 3) plan = [c(3000), owed - c(3000)]; // two instalments
        if (m.key === '2026-08' && t.n === 1) plan = [owed + c(500)]; // overpaid: PHP 500 credit to September
        if (m.key === '2026-09' && t.n === 2) plan = [c(3000)]; // partial, balance still due
        if (m.key === '2026-09' && t.n === 7) plan = []; // unpaid, overdue after 2026-10-05
        if (m.key === '2026-09' && t.n === 10) plan = [owed + c(1000)]; // overpaid before moving out
        for (const amount of plan) {
          if (amount <= 0) continue;
          await who.post('/v1/payments', { billNumber: bill, transactionReference: nextRef(t.n % 2 ? 'GCASH' : 'BANK'), amountCentavos: amount, currency: PHP });
        }
      }
    }

    async function billingRun(cycle: string, month: string): Promise<void> {
      const client = await sql.connect();
      try {
        await client.query('BEGIN');
        const cyc = (await client.query(
          `SELECT cycle_id,period_start::text,period_end::text,status FROM billing_cycle WHERE cycle_code=$1 FOR UPDATE`, [cycle],
        )).rows[0];
        if (!cyc || cyc.status !== 'open') throw new SeedError(`cycle ${cycle} is not open`);
        // Recipients: stays of the property overlapping the period (BR-UTIL-13; no demo space is restricted).
        const stays = (await client.query(
          `SELECT t.tenancy_id,t.tenancy_code,s.unit_id,s.room_id,r.monthly_rent
             FROM tenancy t CROSS JOIN LATERAL lintel_space_context(t.unit_id,t.room_id,t.bed_space_id) s
             JOIN rental_rate r ON r.rate_id=t.rate_id JOIN billing_cycle b ON b.cycle_id=$1
            WHERE s.property_id=b.property_id AND t.stay && daterange(b.period_start,b.period_end,'[)')
            ORDER BY t.tenancy_id`, [cyc.cycle_id],
        )).rows as { tenancy_id: string; tenancy_code: string; unit_id: string; room_id: string | null; monthly_rent: string }[];
        const charges = (await client.query(
          `SELECT c.charge_id,c.unit_id,c.room_id,c.scope,(c.amount*100)::bigint AS centavos,
                  (SELECT rule_id FROM allocation_rule r WHERE r.property_id=b.property_id AND r.is_active AND (r.unit_id IS NULL OR r.unit_id=c.unit_id)
                     AND r.scope=c.scope AND (r.utility_type IS NULL OR r.utility_type=c.utility_type)) AS rule_id
             FROM utility_charge c JOIN billing_cycle b USING(cycle_id) WHERE c.cycle_id=$1 ORDER BY c.charge_id`, [cyc.cycle_id],
        )).rows as { charge_id: string; unit_id: string; room_id: string | null; scope: string; centavos: string; rule_id: string | null }[];
        for (const ch of charges) {
          if (!ch.rule_id) throw new SeedError(`no single matching rule for charge ${ch.charge_id}`);
          const recipients = stays.filter(s => s.unit_id === ch.unit_id && (ch.scope !== 'room' || s.room_id === ch.room_id));
          if (!recipients.length) throw new SeedError(`charge ${ch.charge_id} has no eligible recipient (BR-BILL-15)`);
          // Largest Remainder over equal weights: floor shares, leftover centavos by tenancy_id ASC (BR-UTIL-05/08).
          const total = BigInt(ch.centavos);
          const n = BigInt(recipients.length);
          const base = total / n;
          let leftover = total - base * n;
          for (const s of recipients) {
            const share = base + (leftover > 0n ? 1n : 0n);
            if (leftover > 0n) leftover -= 1n;
            await client.query(
              `INSERT INTO utility_allocation(charge_id,tenancy_id,allocation_rule_id,amount,occupant_count) VALUES($1,$2,$3,$4::numeric/100,$5)`,
              [ch.charge_id, s.tenancy_id, ch.rule_id, share.toString(), recipients.length],
            );
          }
        }
        for (const s of stays) {
          const bill = (await client.query(
            `INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
             SELECT $1,cycle_id,$2,'regular',billing_date,due_date FROM billing_cycle WHERE cycle_id=$3 RETURNING bill_id`,
            [`BILL-${month}-${s.tenancy_code}`, s.tenancy_id, cyc.cycle_id],
          )).rows[0];
          await client.query(`INSERT INTO bill_item(bill_id,item_key,kind,description,amount) VALUES($1,'rent','rent',$2,$3)`,
            [bill.bill_id, `Bed space rent, ${monthName(month)}`, s.monthly_rent]);
          await client.query(
            `INSERT INTO bill_item(bill_id,item_key,kind,description,amount,allocation_id)
             SELECT $1,'util:'||c.charge_id,'utility',c.description,a.amount,a.allocation_id
               FROM utility_allocation a JOIN utility_charge c USING(charge_id)
              WHERE a.tenancy_id=$2 AND c.cycle_id=$3 AND a.amount>0 ORDER BY c.charge_id`,
            [bill.bill_id, s.tenancy_id, cyc.cycle_id],
          );
        }
        await client.query(`UPDATE billing_cycle SET status='posted',posted_at=now(),run_idempotency_key=$2 WHERE cycle_id=$1`,
          [cyc.cycle_id, `DEMO-SEED-${cycle}`]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }

    // 6. Upkeep during the stays: a repaired normal-wear aircon report, and a
    // tenant's open report still waiting for verification.
    await landlord.post('/v1/damage-reports', {
      reportCode: 'REPORT-DEMO-AC-1503', unitCode: 'U-KTP-1503', roomCode: 'U-KTP-1503-BR1', assetCode: 'ASSET-U-KTP-1503-BR1-AC',
      issueCategoryCode: 'CAT-AIRCON', description: 'Aircon in Bedroom 1 blows warm air after an hour', reportedAt: '2026-08-12T21:15:00+08:00',
    });
    await landlord.post('/v1/damage-reports/REPORT-DEMO-AC-1503/verify', { classification: 'normal_wear' });
    await landlord.post('/v1/damage-reports/REPORT-DEMO-AC-1503/transition', { status: 'FOR_REPAIR' });
    await landlord.post('/v1/damage-reports/REPORT-DEMO-AC-1503/repairs', {
      action: 'Cleaned the filters and coil, topped up refrigerant', costCentavos: c(1850), currency: PHP, repairedAt: '2026-08-14T10:00:00+08:00',
    });
    await landlord.post('/v1/damage-reports/REPORT-DEMO-AC-1503/transition', { status: 'REPAIRED' });
    await landlord.post('/v1/damage-reports/REPORT-DEMO-AC-1503/transition', { status: 'CLOSED', resolutionNote: 'Cooling normal after service' });
    const tenant05 = await session(ACCOUNTS.tenants[5]);
    await tenant05.post('/v1/damage-reports', {
      reportCode: 'REPORT-DEMO-REF-0801', unitCode: 'U-SMP-0801', assetCode: 'ASSET-U-SMP-0801-REF', issueCategoryCode: 'CAT-APPLIANCE',
      description: 'Refrigerator door gasket is loose and the door does not seal', reportedAt: '2026-10-15T19:40:00+08:00',
    });

    // 7. Move-outs on 2026-10-01 (stays end the morning of October 1; the
    // final bills sit in the September cycles).
    // TEN-DEMO-04: verified tenant-caused damage charged on the final bill,
    // deposit applied to it, the rest refunded, pool settled.
    const t4 = TENANTS[3];
    await staff.post(`/v1/tenancies/${tenancyCode(4)}/close`, { moveOut: '2026-10-01', billingCycleCode: cycleCode('SMP', '2026-09') });
    const out4 = `INSP-OUT-${tenancyCode(4)}`;
    await staff.post('/v1/damage-reports', {
      reportCode: 'REPORT-DEMO-04-BED', unitCode: 'U-SMP-0801', roomCode: 'U-SMP-0801-BR1', spaceCode: t4.bed, tenancyCode: tenancyCode(4),
      assetCode: `ASSET-${t4.bed}`, issueCategoryCode: 'CAT-FURNITURE', description: 'Bed side rail cracked and two slats missing at move-out',
      reportedAt: '2026-10-01T10:30:00+08:00',
    });
    await staff.post('/v1/damage-reports/REPORT-DEMO-04-BED/verify', {
      classification: 'tenant_caused', tenancyCode: tenancyCode(4), inspectionCode: out4,
      baselineConditionCode: `COND-INSP-IN-${tenancyCode(4)}-ASSET-${t4.bed}`,
    });
    await perform(staff, out4, t4.bed, { [`ASSET-${t4.bed}`]: ['damaged', 'Side rail cracked; two slats missing'] });
    await staff.post(`/v1/inspections/${out4}/verified-charge`, {
      tenancyCode: tenancyCode(4), amountCentavos: c(1200), currency: PHP, evidenceRefs: [], reportCodes: ['REPORT-DEMO-04-BED'],
    });
    await staff.post('/v1/damage-reports/REPORT-DEMO-04-BED/transition', { status: 'FOR_REPAIR' });
    await staff.post('/v1/damage-reports/REPORT-DEMO-04-BED/repairs', {
      action: 'Replaced the side rail and two slats', costCentavos: c(1200), currency: PHP, repairedAt: '2026-10-03T14:00:00+08:00',
    });
    await staff.post('/v1/damage-reports/REPORT-DEMO-04-BED/transition', { status: 'REPAIRED' });
    await staff.post('/v1/damage-reports/REPORT-DEMO-04-BED/transition', { status: 'CLOSED', resolutionNote: 'Repaired; cost charged on the final bill' });
    const final4 = `FINAL-${cycleCode('SMP', '2026-09')}-${tenancyCode(4)}`;
    const deposit4 = c(roomOf(t4.bed).rentPesos);
    const damageDue = await due(staff, final4);
    await staff.post(`/v1/tenancies/${tenancyCode(4)}/deposit-settlements`, { kind: 'deposit_apply', billNumber: final4, amountCentavos: damageDue, currency: PHP });
    await staff.post(`/v1/tenancies/${tenancyCode(4)}/deposit-settlements`, { kind: 'refund', amountCentavos: deposit4 - damageDue, currency: PHP });
    await staff.post(`/v1/tenancies/${tenancyCode(4)}/deposit-settlements`, { kind: 'settlement', amountCentavos: 0, currency: PHP });

    // TEN-DEMO-10: clean move-out; the whole deposit is refunded and the
    // September overpayment left as credit becomes a refund owed (ADR0022),
    // which the landlord pays out.
    const t10 = TENANTS[9];
    await landlord.post(`/v1/tenancies/${tenancyCode(10)}/close`, { moveOut: '2026-10-01', billingCycleCode: cycleCode('KTP', '2026-09') });
    await perform(landlord, `INSP-OUT-${tenancyCode(10)}`, t10.bed);
    await landlord.post(`/v1/tenancies/${tenancyCode(10)}/deposit-settlements`, { kind: 'refund', amountCentavos: c(roomOf(t10.bed).rentPesos), currency: PHP });
    await landlord.post(`/v1/tenancies/${tenancyCode(10)}/deposit-settlements`, { kind: 'settlement', amountCentavos: 0, currency: PHP });
    const refunds = await landlord.get(`/v1/tenancies/${tenancyCode(10)}/credit-refunds`);
    const owed = (refunds.items ?? refunds).find((r: { status: string }) => r.status === 'owed');
    if (!owed) throw new SeedError('expected a credit refund owed to TEN-DEMO-10');
    await landlord.post(`/v1/credit-refunds/${owed.refundCode}/payout`, { transactionReference: 'DEMO-BANK-REFUND-0001' });

    // 8. Maintenance (SQL as lintel_app; the schedule and task writes are not built).
    await sql.query(
      `INSERT INTO maintenance_schedule(schedule_code,asset_id,interval_days,next_due_date)
       SELECT 'SCHED-'||a.asset_code,a.asset_id,90,CASE WHEN a.asset_code LIKE 'ASSET-U-SMP-%' THEN DATE '2026-10-28' ELSE DATE '2026-11-05' END
         FROM property_asset a WHERE a.asset_type='aircon' ORDER BY a.asset_code`,
    );
    await sql.query(
      `INSERT INTO maintenance_task(task_code,schedule_id,asset_id,due_date,status,completed_at)
       SELECT x.task,s.schedule_id,s.asset_id,x.due::date,x.status,x.completed::timestamptz
         FROM (VALUES
           ('TASK-DEMO-AC-SMP-BR1-JUL','SCHED-ASSET-U-SMP-0801-BR1-AC','2026-07-30','done','2026-07-30 15:00:00+08'),
           ('TASK-DEMO-AC-SMP-BR1-OCT','SCHED-ASSET-U-SMP-0801-BR1-AC','2026-10-28','pending',NULL),
           ('TASK-DEMO-AC-KTP-BR2-OCT','SCHED-ASSET-U-KTP-1503-BR2-AC','2026-10-12','pending',NULL)) x(task,schedule,due,status,completed)
         JOIN maintenance_schedule s ON s.schedule_code=x.schedule`,
    );

    const summary = (await sql.query(`SELECT
        (SELECT count(*) FROM property)::int AS properties, (SELECT count(*) FROM rental_unit)::int AS units,
        (SELECT count(*) FROM room)::int AS rooms, (SELECT count(*) FROM bed_space)::int AS beds,
        (SELECT count(*) FROM tenant)::int AS tenants, (SELECT count(*) FROM tenancy)::int AS tenancies,
        (SELECT count(*) FROM billing_cycle WHERE status='posted')::int AS posted_cycles, (SELECT count(*) FROM bill)::int AS bills,
        (SELECT count(*) FROM payment)::int AS payments, (SELECT count(*) FROM payment_credit)::int AS credits,
        (SELECT count(*) FROM verified_charge)::int AS verified_charges, (SELECT count(*) FROM credit_refund_payout)::int AS refund_payouts,
        (SELECT count(*) FROM inspection WHERE status='performed')::int AS performed_inspections,
        (SELECT count(*) FROM maintenance_task)::int AS maintenance_tasks, (SELECT count(*) FROM app_user)::int AS accounts`)).rows[0];
    console.log(JSON.stringify({ seed: 'demo', loaded: true, ...summary }));
  } finally {
    await database.close();
  }
}

function monthName(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

main().catch(error => {
  // Seed errors carry the route answer; other errors print their class only, never a connection string.
  if (error instanceof SeedError) console.error(`[lintel-demo-seed] ${error.message}`);
  else console.error(`[lintel-demo-seed] failed: ${error?.name ?? 'Error'}${error?.code ? ` (SQLSTATE ${error.code})` : ''} ${error?.message ?? ''}`);
  process.exit(1);
});
