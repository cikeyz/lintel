// BE-A3 (#144): Scoped private evidence storage on real PostgreSQL 16 (SR-29,
// SR-10, SR-12, FR-008 scope, FR-010/012/018 attachments, FR-024 replay,
// NFR-SEC-006 no-store headers).
import { randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schemas } from '../../contracts/zod/index.ts';
import { MAX_JSON_BYTES } from '../core/http.ts';
import { resolveSafeEvidenceFile } from '../care/evidence-routes.ts';
import {
  ORIGIN, authed, count, createUser, ensureProperty, expectProblem, get, harness, login, nextIp, post, testConfig,
  type Harness, type Session, type TestUser,
} from './helpers.ts';

// Minimal valid binary headers for JPEG, PNG (1x1 transparent) and WebP.
const JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);
const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==',
  'base64',
);
const WEBP_BYTES = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x14, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c,
  0x07, 0x00, 0x00, 0x00, 0x2f, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
]);

let evidenceDir: string;
let h: Harness;
let admin: Session;
let landlordA: Session; // PROP-EV-A only
let landlordAUser: TestUser;
let landlordB: Session; // PROP-EV-B only
let tenant1: Session; // T-EV-1 active stay on PROP-EV-A / R-EV-A1-1-B1
let tenant1User: TestUser;
let tenant2: Session; // T-EV-2 active stay on PROP-EV-A / R-EV-A1-1-B2
let homelessTenant: Session; // T-EV-3, no active stay

async function q<T extends Record<string, unknown> = Record<string, unknown>>(sqlText: string, params: unknown[] = []): Promise<T[]> {
  return (await h.fixtures.query<T>(sqlText, params)).rows;
}

const idem = (s: Session, k = randomUUID()) => authed(s, { 'Idempotency-Key': k });

beforeAll(async () => {
  evidenceDir = mkdtempSync(join(tmpdir(), 'lintel-ev-test-'));
  h = harness({ config: testConfig({ evidenceRoot: evidenceDir }) });

  for (const code of ['PROP-EV-A', 'PROP-EV-B']) await ensureProperty(h.fixtures, code);
  for (const [unit, prop] of [['U-EV-A1', 'PROP-EV-A'], ['U-EV-B1', 'PROP-EV-B']]) {
    await q(`INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$1 FROM property WHERE property_code=$2`, [unit, prop]);
  }
  for (const [room, unit] of [['R-EV-A1-1', 'U-EV-A1'], ['R-EV-B1-1', 'U-EV-B1']]) {
    await q(`INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$1,$1,'bedroom',2 FROM rental_unit WHERE unit_code=$2`, [room, unit]);
    await q(`INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$1||'-B'||n,'B'||n FROM room, generate_series(1,2) n WHERE room_code=$1`, [room]);
  }
  await q(`INSERT INTO property_asset(asset_code,unit_id,room_id,bed_space_id,asset_type,description,created_at)
    SELECT 'ASSET-EV-BED1',r.unit_id,r.room_id,b.bed_space_id,'bed','Synthetic bed 1',now()-interval '30 days'
    FROM bed_space b JOIN room r USING(room_id) WHERE b.space_code='R-EV-A1-1-B1'`);
  await q(`INSERT INTO issue_category(category_code,name) VALUES ('CAT-EV-GEN','general') ON CONFLICT DO NOTHING`);

  for (const [tCode, bed] of [['T-EV-1', 'R-EV-A1-1-B1'], ['T-EV-2', 'R-EV-A1-1-B2']]) {
    await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name)
      SELECT $1,property_id,'Synthetic Evidence Tenant' FROM property WHERE property_code='PROP-EV-A'`, [tCode]);
    await q(`INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent)
      SELECT 'RATE-'||$1,u.property_id,b.bed_space_id,4200
      FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`, [bed]);
    await q(`INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay)
      SELECT 'TEN-'||$1,tn.tenant_id,rr.rate_id,rr.bed_space_id,daterange(current_date-15,NULL,'[)')
      FROM tenant tn, rental_rate rr WHERE tn.tenant_code=$1 AND rr.rate_code='RATE-'||$2`, [tCode, bed]);
  }
  await q(`INSERT INTO tenant(tenant_code,registration_property_id,full_name)
    SELECT 'T-EV-3',property_id,'Homeless Evidence Tenant' FROM property WHERE property_code='PROP-EV-A'`);

  const adminUser = await createUser(h.fixtures, 'admin');
  landlordAUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-EV-A'] });
  const landlordBUser = await createUser(h.fixtures, 'landlord', { grants: ['PROP-EV-B'] });
  tenant1User = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-EV-1' });
  const tenant2User = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-EV-2' });
  const homelessUser = await createUser(h.fixtures, 'tenant', { tenantCode: 'T-EV-3' });

  admin = await login(h, adminUser.email);
  h.ip = nextIp();
  landlordA = await login(h, landlordAUser.email);
  h.ip = nextIp();
  landlordB = await login(h, landlordBUser.email);
  h.ip = nextIp();
  tenant1 = await login(h, tenant1User.email);
  h.ip = nextIp();
  tenant2 = await login(h, tenant2User.email);
  h.ip = nextIp();
  homelessTenant = await login(h, homelessUser.email);
});

afterAll(async () => {
  await h.close();
  if (evidenceDir && existsSync(evidenceDir)) {
    rmSync(evidenceDir, { recursive: true, force: true });
  }
});

beforeEach(() => { h.ip = nextIp(); });

describe('BE-A3 scoped private evidence storage (SR-29)', () => {
  it('TC-FR-012-APP-39 uploads JPEG, PNG and WebP to private storage, replays idempotently, serves with Cache-Control no-store, and links onto condition_record and damage_report', async () => {
    const kJpeg = randomUUID();
    const upJpeg = await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/jpeg', contentBase64: JPEG_BYTES.toString('base64'),
    }, idem(landlordA, kJpeg));
    expect(upJpeg.status).toBe(201);
    const jpegRes = await upJpeg.json() as { resultId: string; resource: string; code: string };
    expect(schemas.MutationResult.safeParse(jpegRes).success).toBe(true);
    expect(jpegRes).toMatchObject({ resource: 'evidence', code: 'CREATED' });
    expect(jpegRes.resultId).toMatch(/^EV-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);

    // Same Idempotency-Key + same body returns 200 DUPLICATE_IGNORED with identical resultId; changed body returns 422 KEY_REUSE.
    const replay = await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/jpeg', contentBase64: JPEG_BYTES.toString('base64'),
    }, idem(landlordA, kJpeg));
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ resultId: jpegRes.resultId, resource: 'evidence', code: 'DUPLICATE_IGNORED' });
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, idem(landlordA, kJpeg)), 422, 'KEY_REUSE');

    // Verify private disk file exists inside evidenceDir/<property_id>/.
    const [propA] = await q<{ property_id: string }>(`SELECT property_id::text AS property_id FROM property WHERE property_code='PROP-EV-A'`);
    const diskFile = resolveSafeEvidenceFile(evidenceDir, propA.property_id, jpegRes.resultId);
    expect(existsSync(diskFile)).toBe(true);

    // Upload PNG (admin on PROP-EV-B) and WebP (tenant1 on own stay property PROP-EV-A).
    const upPng = await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-B', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, idem(admin));
    expect(upPng.status).toBe(201);
    const pngRef = ((await upPng.json()) as { resultId: string }).resultId;

    const upWebp = await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/webp', contentBase64: WEBP_BYTES.toString('base64'),
    }, idem(tenant1));
    expect(upWebp.status).toBe(201);
    const webpRef = ((await upWebp.json()) as { resultId: string }).resultId;

    // GET /v1/evidence/{evidenceRef} returns EvidenceObject with Cache-Control: no-store.
    const readJpeg = await get(h, `/v1/evidence/${jpegRes.resultId}`, { Cookie: landlordA.cookie });
    expect(readJpeg.status).toBe(200);
    expect(readJpeg.headers.get('cache-control')).toBe('no-store');
    const obj = await readJpeg.json();
    expect(schemas.EvidenceObject.safeParse(obj).success).toBe(true);
    expect(obj).toEqual({
      evidenceRef: jpegRes.resultId,
      mediaType: 'image/jpeg',
      contentBase64: JPEG_BYTES.toString('base64'),
    });

    // Attach landlordA's JPEG to a condition_record and tenant1's WebP to tenant1's damage_report; cross-property pngRef on PROP-EV-A returns 404.
    await expectProblem(await post(h, '/v1/condition-records', {
      conditionCode: 'COND-EV-CROSS', assetCode: 'ASSET-EV-BED1', conditionState: 'good', attachmentRefs: [pngRef],
    }, idem(landlordA)), 404, 'NOT_FOUND');

    expect((await post(h, '/v1/condition-records', {
      conditionCode: 'COND-EV-1', assetCode: 'ASSET-EV-BED1', conditionState: 'good', attachmentRefs: [jpegRes.resultId],
    }, idem(landlordA))).status).toBe(201);
    const condRead = await (await get(h, '/v1/condition-records/COND-EV-1', { Cookie: landlordA.cookie })).json() as { attachmentRefs: string[] };
    expect(condRead.attachmentRefs).toEqual([jpegRes.resultId]);

    expect((await post(h, '/v1/damage-reports', {
      reportCode: 'RPT-EV-TEN1', unitCode: 'U-EV-A1', roomCode: 'R-EV-A1-1', spaceCode: 'R-EV-A1-1-B1',
      assetCode: 'ASSET-EV-BED1', issueCategoryCode: 'CAT-EV-GEN', description: 'Torn mattress seam', attachmentRefs: [webpRef],
    }, idem(tenant1))).status).toBe(201);
    const rptRead = await (await get(h, '/v1/damage-reports/RPT-EV-TEN1', { Cookie: tenant1.cookie })).json() as { attachmentRefs: string[] };
    expect(rptRead.attachmentRefs).toEqual([webpRef]);
  });

  it('TC-FR-008-APP-42 enforces strict no-oracle 404 scoping across landlords, tenants, and revoked grants on upload, replay and download', async () => {
    const upA = await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, idem(landlordA));
    expect(upA.status).toBe(201);
    const staffOnlyRef = ((await upA.json()) as { resultId: string }).resultId;

    const upTen1 = await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, idem(tenant1));
    expect(upTen1.status).toBe(201);
    const ten1Ref = ((await upTen1.json()) as { resultId: string }).resultId;

    // Upload scope refusals: landlordA on PROP-EV-B -> 404; tenant1 on PROP-EV-B -> 404; homelessTenant on PROP-EV-A -> 404.
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-B', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, idem(landlordA)), 404, 'NOT_FOUND');
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-B', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, idem(tenant1)), 404, 'NOT_FOUND');
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, idem(homelessTenant)), 404, 'NOT_FOUND');

    // Download scope: admin & landlordA read both; landlordB gets 404; tenant1 reads own ten1Ref (200) but gets 404 on staffOnlyRef; tenant2 gets 404 on ten1Ref.
    expect((await get(h, `/v1/evidence/${staffOnlyRef}`, { Cookie: admin.cookie })).status).toBe(200);
    expect((await get(h, `/v1/evidence/${ten1Ref}`, { Cookie: landlordA.cookie })).status).toBe(200);
    expect((await get(h, `/v1/evidence/${ten1Ref}`, { Cookie: tenant1.cookie })).status).toBe(200);
    await expectProblem(await get(h, `/v1/evidence/${staffOnlyRef}`, { Cookie: landlordB.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, `/v1/evidence/${staffOnlyRef}`, { Cookie: tenant1.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, `/v1/evidence/${ten1Ref}`, { Cookie: tenant2.cookie }), 404, 'NOT_FOUND');
    await expectProblem(await get(h, `/v1/evidence/EV-${randomUUID()}`, { Cookie: admin.cookie }), 404, 'NOT_FOUND');

    // Tenant cannot attach staffOnlyRef onto a tenant-filed damage report (404).
    await expectProblem(await post(h, '/v1/damage-reports', {
      reportCode: 'RPT-EV-SPOOF', unitCode: 'U-EV-A1', roomCode: 'R-EV-A1-1', spaceCode: 'R-EV-A1-1-B1',
      issueCategoryCode: 'CAT-EV-GEN', description: 'Attempted foreign ref', attachmentRefs: [staffOnlyRef],
    }, idem(tenant1)), 404, 'NOT_FOUND');

    // Revoking landlordA's property grant causes both GET and committed Idempotency-Key upload replay to return 404 NOT_FOUND.
    const kRevoke = randomUUID();
    const revokeBody = { propertyCode: 'PROP-EV-A', mediaType: 'image/jpeg', contentBase64: JPEG_BYTES.toString('base64') };
    expect((await post(h, '/v1/evidence', revokeBody, idem(landlordA, kRevoke))).status).toBe(201);
    await q(`DELETE FROM user_property_access WHERE user_id = $1`, [landlordAUser.id]);
    try {
      await expectProblem(await post(h, '/v1/evidence', revokeBody, idem(landlordA, kRevoke)), 404, 'NOT_FOUND');
      await expectProblem(await get(h, `/v1/evidence/${staffOnlyRef}`, { Cookie: landlordA.cookie }), 404, 'NOT_FOUND');
    } finally {
      await q(`INSERT INTO user_property_access(user_id,property_id) SELECT $1,property_id FROM property WHERE property_code='PROP-EV-A'`, [landlordAUser.id]);
    }
    void tenant1User;
  });

  it('TC-FR-012-APP-40 rejects disguised magic bytes (422 FR-012), unsupported media types, oversize payloads, path traversal, and unauthenticated/CSRF violations', async () => {
    const beforeAudit = await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action = 'EVIDENCE_CREATE'`);

    // Disguised PDF (%PDF-1.5) declared as image/jpeg -> 422 UNPROCESSABLE rule FR-012.
    const pdfBytes = Buffer.from('%PDF-1.5\n1 0 obj\n<<>>\nendobj\n', 'utf8');
    const badPdf = await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/jpeg', contentBase64: pdfBytes.toString('base64'),
    }, idem(landlordA)), 422, 'UNPROCESSABLE');
    expect(badPdf.rule).toBe('FR-012');

    // PNG bytes declared as image/jpeg -> 422 UNPROCESSABLE rule FR-012.
    const mismatch = await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/jpeg', contentBase64: PNG_BYTES.toString('base64'),
    }, idem(landlordA)), 422, 'UNPROCESSABLE');
    expect(mismatch.rule).toBe('FR-012');

    // Truncated RIFF without WEBP signature -> 422 UNPROCESSABLE rule FR-012.
    const badWebp = await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/webp', contentBase64: Buffer.from('RIFF1234WAVEfmt ').toString('base64'),
    }, idem(landlordA)), 422, 'UNPROCESSABLE');
    expect(badWebp.rule).toBe('FR-012');

    // Unsupported mediaType (application/pdf) and invalid base64 -> 400 INVALID_INPUT.
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'application/pdf', contentBase64: pdfBytes.toString('base64'),
    }, idem(landlordA)), 400, 'INVALID_INPUT');
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/png', contentBase64: 'not-valid-base64!!!',
    }, idem(landlordA)), 400, 'INVALID_INPUT');

    // Oversize JSON body (> MAX_JSON_BYTES = 262144) -> 400 INVALID_INPUT.
    const hugeBase64 = Buffer.alloc(210_000, 0xff).toString('base64');
    expect(hugeBase64.length).toBeGreaterThan(MAX_JSON_BYTES);
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/jpeg', contentBase64: hugeBase64,
    }, idem(landlordA)), 400, 'INVALID_INPUT');

    // Auth / CSRF / Origin guards.
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, { 'Idempotency-Key': randomUUID() }), 401, 'SESSION_INVALID');
    await expectProblem(await get(h, `/v1/evidence/EV-${randomUUID()}`), 401, 'SESSION_INVALID');
    await expectProblem(await post(h, '/v1/evidence', {
      propertyCode: 'PROP-EV-A', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64'),
    }, { Cookie: landlordA.cookie, 'Idempotency-Key': randomUUID() }), 403, 'CSRF_TOKEN');
    await expectProblem(await Promise.resolve(h.app.request('/v1/evidence', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json', ...idem(landlordA) },
      body: JSON.stringify({ propertyCode: 'PROP-EV-A', mediaType: 'image/png', contentBase64: PNG_BYTES.toString('base64') }),
    })), 403, 'CSRF_ORIGIN');

    // Path traversal attempts via HTTP and direct helper call never escape evidenceDir.
    await expectProblem(await get(h, '/v1/evidence/..%2F..%2F.env', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
    await expectProblem(await get(h, '/v1/evidence/EV-..%2Fsecret', { Cookie: admin.cookie }), 400, 'INVALID_INPUT');
    expect(() => resolveSafeEvidenceFile(evidenceDir, '../etc', `EV-${randomUUID()}`)).toThrow();
    expect(() => resolveSafeEvidenceFile(evidenceDir, '1', 'EV-../../.env')).toThrow();

    expect(await count(h.fixtures, `SELECT count(*) AS n FROM audit_log WHERE action = 'EVIDENCE_CREATE'`)).toBe(beforeAudit);
  });

  it('TC-FR-018-APP-31 serves synthetic PNG fallback for DB-seeded evidence refs when EVIDENCE_ROOT is unconfigured while preserving strict scope', async () => {
    const seededRef = `EV-${randomUUID()}`;
    await q(`INSERT INTO damage_report(report_code,unit_id,room_id,bed_space_id,tenancy_id,asset_id,issue_category_id,description,reported_by,attachment_refs)
      SELECT 'RPT-EV-SEEDED',u.unit_id,r.room_id,b.bed_space_id,t.tenancy_id,pa.asset_id,ic.issue_category_id,
             'Seeded fixture report with synthetic ref',$1,ARRAY[$2]
      FROM tenancy t JOIN bed_space b ON b.bed_space_id=t.bed_space_id JOIN room r ON r.room_id=b.room_id
      JOIN rental_unit u ON u.unit_id=r.unit_id JOIN property_asset pa ON pa.bed_space_id=b.bed_space_id
      CROSS JOIN issue_category ic WHERE t.tenancy_code='TEN-T-EV-1' AND ic.category_code='CAT-EV-GEN'`, [tenant1User.id, seededRef]);

    const fallbackHarness = harness({ config: testConfig({ evidenceRoot: null }) });
    try {
      const fAdmin = await login(fallbackHarness, (await createUser(fallbackHarness.fixtures, 'admin')).email);
      fallbackHarness.ip = nextIp();
      const fTen1 = await login(fallbackHarness, tenant1User.email);
      fallbackHarness.ip = nextIp();
      const fLandlordB = await login(fallbackHarness, (await createUser(fallbackHarness.fixtures, 'landlord', { grants: ['PROP-EV-B'] })).email);

      const okAdmin = await get(fallbackHarness, `/v1/evidence/${seededRef}`, { Cookie: fAdmin.cookie });
      expect(okAdmin.status).toBe(200);
      const body = await okAdmin.json();
      expect(schemas.EvidenceObject.safeParse(body).success).toBe(true);
      expect(body).toMatchObject({ evidenceRef: seededRef, mediaType: 'image/png' });

      // Submitting tenant1 can also read own report's seeded ref; out-of-scope landlordB and unknown refs still get 404.
      expect((await get(fallbackHarness, `/v1/evidence/${seededRef}`, { Cookie: fTen1.cookie })).status).toBe(200);
      await expectProblem(await get(fallbackHarness, `/v1/evidence/${seededRef}`, { Cookie: fLandlordB.cookie }), 404, 'NOT_FOUND');
      await expectProblem(await get(fallbackHarness, `/v1/evidence/EV-${randomUUID()}`, { Cookie: fAdmin.cookie }), 404, 'NOT_FOUND');
    } finally {
      await fallbackHarness.close();
    }
  });
});
