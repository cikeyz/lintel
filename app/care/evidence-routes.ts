// Lintel Upkeep scoped private evidence storage (POST /v1/evidence and
// GET /v1/evidence/{evidenceRef}; SR-29, SR-10, SR-12, FR-008 scope,
// FR-010/012/018 attachments, FR-024 replay, NFR-SEC-006 no-store).
//
// Files are stored outside APP_WEB_ROOT under EVIDENCE_ROOT/<property_id>/ and
// are never served statically. Upload re-checks property or active-stay scope
// before Idempotency-Key replay, verifies binary magic signatures against the
// declared image mediaType (422 rule FR-012 on mismatch), writes atomically to
// disk behind strict path-containment checks, and records EVIDENCE_CREATE in
// audit_log. Retrieval enforces role, property and tenancy scope (unknown or
// out-of-scope refs answer the same 404 NOT_FOUND) with Cache-Control: no-store.
// When EVIDENCE_ROOT is unconfigured (null), an ephemeral private directory
// backs uploads and DB-seeded EV-* fixtures fall back to a synthetic 1x1 PNG.
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import type { Executor } from '../core/db.ts';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';
import { TENANCY_SPACE } from '../rent/tenancy-routes.ts';
import { guardProblem } from './care-common.ts';

type MediaType = 'image/jpeg' | 'image/png' | 'image/webp';

interface EvidenceUploadBody {
  propertyCode: string;
  mediaType: MediaType;
  contentBase64: string;
}

const EVIDENCE_REF_RE = /^EV-[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const PROPERTY_ID_RE = /^\d+$/;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SYNTHETIC_PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==';

/**
 * Resolve an evidence binary path strictly inside rootDir/<propertyId>/<evidenceRef>.bin.
 * Rejects malformed identifiers, null bytes, and any path that escapes rootDir.
 */
export function resolveSafeEvidenceFile(rootDir: string, propertyId: string, evidenceRef: string): string {
  if (!rootDir || rootDir.includes('\0')) throw new Error('Invalid evidence root directory');
  if (!PROPERTY_ID_RE.test(propertyId)) throw new Error('Invalid property identifier');
  if (!EVIDENCE_REF_RE.test(evidenceRef)) throw new Error('Invalid evidence reference');
  const resolvedRoot = resolve(rootDir);
  const target = resolve(resolvedRoot, propertyId, `${evidenceRef}.bin`);
  const rel = relative(resolvedRoot, target);
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
    throw new Error('Evidence path escapes root directory');
  }
  return target;
}

function validateImageMagic(mediaType: MediaType, bytes: Buffer): void {
  let valid = false;
  if (mediaType === 'image/jpeg') {
    valid = bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  } else if (mediaType === 'image/png') {
    valid = bytes.length >= 8 && bytes.subarray(0, 8).equals(PNG_MAGIC);
  } else if (mediaType === 'image/webp') {
    valid = bytes.length >= 12
      && bytes.subarray(0, 4).toString('ascii') === 'RIFF'
      && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (!valid) {
    throw guardProblem('FR-012', 'The decoded payload does not match the declared image mediaType.');
  }
}

async function resolveUploadProperty(executor: Executor, actor: Actor, propertyCode: string): Promise<{ property_id: string }> {
  if (actor.role === 'tenant') {
    if (actor.tenantId === null) throw problems.notFound();
    const rows = await executor.execute<{ property_id: string }>(sql`
      SELECT p.property_id::text AS property_id
      FROM tenancy t ${TENANCY_SPACE}
      WHERE t.tenant_id = ${actor.tenantId}
        AND t.status = 'active' AND t.stay @> current_date
        AND p.property_code = ${propertyCode}
      LIMIT 1`);
    if (!rows.rows[0]) throw problems.notFound();
    return rows.rows[0];
  }
  const rows = await executor.execute<{ property_id: string }>(sql`
    SELECT p.property_id::text AS property_id FROM property p
    WHERE p.property_code = ${propertyCode} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}`);
  if (!rows.rows[0]) throw problems.notFound();
  return rows.rows[0];
}

async function resolveEvidenceAccess(
  executor: Executor,
  actor: Actor,
  evidenceRef: string,
): Promise<{ propertyId: string; mediaType: MediaType }> {
  if (actor.role === 'tenant') {
    if (actor.tenantId === null) throw problems.notFound();
    const ownUpload = await executor.execute<{ property_id: string; media_type: MediaType | null }>(sql`
      SELECT property_id::text AS property_id, after_row->>'mediaType' AS media_type
      FROM audit_log
      WHERE action = 'EVIDENCE_CREATE' AND target_type = 'evidence'
        AND target_id = ${evidenceRef} AND actor_id = ${actor.userId}
      ORDER BY id DESC LIMIT 1`);
    if (ownUpload.rows[0]) {
      return {
        propertyId: ownUpload.rows[0].property_id,
        mediaType: ownUpload.rows[0].media_type ?? 'image/png',
      };
    }

    const linked = await executor.execute<{ property_id: string }>(sql`
      SELECT u.property_id::text AS property_id
      FROM damage_report d JOIN rental_unit u ON u.unit_id = d.unit_id
      WHERE d.reported_by = ${actor.userId} AND ${evidenceRef} = ANY(d.attachment_refs)
      UNION ALL
      SELECT p.property_id::text AS property_id
      FROM verified_charge vc JOIN tenancy t ON t.tenancy_id = vc.tenancy_id ${TENANCY_SPACE}
      WHERE t.tenant_id = ${actor.tenantId} AND ${evidenceRef} = ANY(vc.evidence_refs)
      LIMIT 1`);
    if (!linked.rows[0]) throw problems.notFound();

    const meta = await executor.execute<{ media_type: MediaType | null }>(sql`
      SELECT after_row->>'mediaType' AS media_type FROM audit_log
      WHERE action = 'EVIDENCE_CREATE' AND target_type = 'evidence' AND target_id = ${evidenceRef}
      ORDER BY id DESC LIMIT 1`);
    return {
      propertyId: linked.rows[0].property_id,
      mediaType: meta.rows[0]?.media_type ?? 'image/png',
    };
  }

  const uploaded = await executor.execute<{ property_id: string; media_type: MediaType | null }>(sql`
    SELECT p.property_id::text AS property_id, al.after_row->>'mediaType' AS media_type
    FROM audit_log al JOIN property p ON p.property_id = al.property_id
    WHERE al.action = 'EVIDENCE_CREATE' AND al.target_type = 'evidence'
      AND al.target_id = ${evidenceRef} AND ${staffPropertyPredicate(actor, sql`p.property_id`)}
    ORDER BY al.id DESC LIMIT 1`);
  if (uploaded.rows[0]) {
    return {
      propertyId: uploaded.rows[0].property_id,
      mediaType: uploaded.rows[0].media_type ?? 'image/png',
    };
  }

  const seeded = await executor.execute<{ property_id: string }>(sql`
    SELECT u.property_id::text AS property_id
    FROM damage_report d JOIN rental_unit u ON u.unit_id = d.unit_id
    WHERE ${evidenceRef} = ANY(d.attachment_refs) AND ${staffPropertyPredicate(actor, sql`u.property_id`)}
    UNION ALL
    SELECT u.property_id::text AS property_id
    FROM condition_record cr JOIN property_asset pa ON pa.asset_id = cr.asset_id JOIN rental_unit u ON u.unit_id = pa.unit_id
    WHERE ${evidenceRef} = ANY(cr.attachment_refs) AND ${staffPropertyPredicate(actor, sql`u.property_id`)}
    UNION ALL
    SELECT p.property_id::text AS property_id
    FROM verified_charge vc JOIN tenancy t ON t.tenancy_id = vc.tenancy_id ${TENANCY_SPACE}
    WHERE ${evidenceRef} = ANY(vc.evidence_refs) AND ${staffPropertyPredicate(actor, sql`p.property_id`)}
    LIMIT 1`);
  if (!seeded.rows[0]) throw problems.notFound();
  return { propertyId: seeded.rows[0].property_id, mediaType: 'image/png' };
}

export function mountEvidenceRoutes(app: Hono<Env>, deps: Deps): void {
  const { db } = deps.database;
  const configuredRoot = deps.config.evidenceRoot ?? null;
  const fallbackRoot = join(tmpdir(), 'lintel-evidence-fallback');
  if (configuredRoot === null) {
    mkdirSync(fallbackRoot, { recursive: true, mode: 0o700 });
  }
  const storageRoot = configuredRoot ?? fallbackRoot;

  mount(app, deps, 'POST', '/v1/evidence', async c => {
    const body = await readBody<EvidenceUploadBody>(c);
    const actor = c.get('actor');
    // wire-rules.md: re-check current scope before any Idempotency-Key replay.
    await resolveUploadProperty(db, actor, body.propertyCode);
    const bytes = Buffer.from(body.contentBase64, 'base64');
    validateImageMagic(body.mediaType, bytes);

    let writtenFile: string | null = null;
    try {
      const out = await runIdempotent(deps.database, {
        actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
        execute: async tx => {
          const prop = await resolveUploadProperty(tx, actor, body.propertyCode);
          const evidenceRef = `EV-${randomUUID()}`;
          const targetFile = resolveSafeEvidenceFile(storageRoot, prop.property_id, evidenceRef);
          await mkdir(dirname(targetFile), { recursive: true, mode: 0o700 });
          const tmpFile = `${targetFile}.tmp-${randomUUID()}`;
          await writeFile(tmpFile, bytes, { mode: 0o600 });
          await rename(tmpFile, targetFile);
          writtenFile = targetFile;
          return {
            result: { resultId: evidenceRef, resource: 'evidence', code: 'CREATED' },
            status: 201,
            audit: {
              action: 'EVIDENCE_CREATE',
              targetType: 'evidence',
              targetId: evidenceRef,
              propertyId: BigInt(prop.property_id),
              before: null,
              after: {
                evidenceRef,
                propertyCode: body.propertyCode,
                mediaType: body.mediaType,
                byteLength: bytes.length,
              },
            },
          } satisfies MutationOutcome;
        },
      });
      return respond(c, out.body, out.status);
    } catch (error) {
      if (writtenFile !== null) {
        await rm(writtenFile, { force: true }).catch(() => {});
      }
      throw error;
    }
  });

  mount(app, deps, 'GET', '/v1/evidence/{evidenceRef}', async c => {
    const rawRef = c.req.param('evidenceRef') ?? '';
    if (!EVIDENCE_REF_RE.test(rawRef)) {
      throw problems.invalidInput('Invalid parameter: evidenceRef', [{ path: 'evidenceRef', message: 'Invalid evidenceRef' }]);
    }
    const actor = c.get('actor');
    const access = await resolveEvidenceAccess(db, actor, rawRef);
    const filePath = resolveSafeEvidenceFile(storageRoot, access.propertyId, rawRef);
    try {
      const bytes = await readFile(filePath);
      return respond(
        c,
        { evidenceRef: rawRef, mediaType: access.mediaType, contentBase64: bytes.toString('base64') },
        200,
        { 'Cache-Control': 'no-store' },
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT' && configuredRoot === null) {
        return respond(
          c,
          { evidenceRef: rawRef, mediaType: 'image/png', contentBase64: SYNTHETIC_PNG_BASE64 },
          200,
          { 'Cache-Control': 'no-store' },
        );
      }
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') {
        throw problems.notFound();
      }
      throw error;
    }
  });
}
