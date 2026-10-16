// Lintel Ledger space writes (FR-001; BR-OCC-01/02/04; ADR0020 D6; contract
// 1.2.0 wire-rules.md): room and bed-space create and the unit, room and bed
// patches. Each runs in the domain Idempotency-Key store. Scope is checked in
// the same statement as the locking read inside the replay transaction, so an
// ungranted or unknown code is 404 before any duplicate answer. The unique
// keys are the arbiters: uq_room_code, uq_room_unit_label, uq_bed_space_code,
// uq_bed_space_room_label and uq_rental_unit_code. A clash is 409
// DUPLICATE_RESOURCE naming the field only. A room capacity cut below the
// current stays is rejected by guard_room (migration 011) and answered as
// 409 CAPACITY_EXCEEDED. A patch that changes nothing is 400 (wire-rules.md).
import { sql } from 'drizzle-orm';
import type { Hono } from 'hono';
import type { Tx } from '../core/db.ts';
import { mount, readBody, respond, type Deps, type Env } from '../core/http.ts';
import { runIdempotent, type MutationOutcome } from '../core/idempotency.ts';
import { HttpProblem, problems } from '../core/problem.ts';
import { staffPropertyPredicate } from '../core/scope.ts';
import { pathCode } from './common.ts';

type CreateRoom = { roomCode: string; roomLabel: string; roomKind: 'studio' | 'bedroom'; capacity: number; hasAc: boolean };
type PatchRoom = { roomLabel?: string; roomKind?: 'studio' | 'bedroom'; capacity?: number; hasAc?: boolean };

/** The SQLSTATE and constraint of a PostgreSQL error, through driver and ORM wrappers. */
function pgError(error: unknown): { code?: string; constraint?: string; message?: string } | null {
  for (let e: unknown = error; e && typeof e === 'object'; e = (e as { cause?: unknown }).cause) {
    const pg = e as { code?: string; constraint?: string; message?: string };
    if (typeof pg.code === 'string' && /^[0-9A-Z]{5}$/.test(pg.code)) return pg;
  }
  return null;
}

/** Run one write under a savepoint so a unique or guard rejection can be answered without aborting the replay transaction. */
async function guarded<T>(tx: Tx, write: (sp: Tx) => Promise<T>, map: (pg: { code?: string; constraint?: string; message?: string }) => HttpProblem | null): Promise<T> {
  try {
    return await tx.transaction(async sp => write(sp as unknown as Tx));
  } catch (error) {
    const pg = pgError(error);
    const problem = pg ? map(pg) : null;
    if (problem) throw problem;
    throw error;
  }
}

const capacityExceeded = () => new HttpProblem(409, 'CAPACITY_EXCEEDED', 'The room capacity cannot be lower than its current stays.',
  { details: [{ path: 'capacity', message: 'Below current occupants' }] });

export function mountSpaceWrites(app: Hono<Env>, deps: Deps): void {
  mount(app, deps, 'POST', '/v1/units/{unitCode}/rooms', async c => {
    const unitCode = pathCode(c, 'unitCode');
    const body = await readBody<CreateRoom>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const unit = await tx.execute<{ unit_id: string; property_id: string }>(sql`
          SELECT u.unit_id::text AS unit_id, u.property_id::text AS property_id FROM rental_unit u
          WHERE u.unit_code = ${unitCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)} FOR UPDATE`);
        if (!unit.rows[0]) throw problems.notFound();
        const { unit_id: unitId, property_id: propertyId } = unit.rows[0];
        const inserted = await tx.execute<{ room_id: string }>(sql`
          INSERT INTO room (unit_id, room_code, room_label, room_kind, capacity, has_ac)
          VALUES (${unitId}, ${body.roomCode}, ${body.roomLabel}, ${body.roomKind}, ${body.capacity}, ${body.hasAc})
          ON CONFLICT DO NOTHING RETURNING room_id::text AS room_id`);
        if (!inserted.rows[0]) {
          const byCode = await tx.execute(sql`SELECT 1 FROM room WHERE room_code = ${body.roomCode}`);
          if (byCode.rows.length) throw problems.duplicate('roomCode', 'A room with this code already exists.');
          throw problems.duplicate('roomLabel', 'A room with this label already exists in the unit.');
        }
        return {
          result: { resultId: body.roomCode, resource: 'room', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'ROOM_CREATE', targetType: 'room', targetId: body.roomCode, propertyId: BigInt(propertyId),
            before: null, after: { roomCode: body.roomCode, unitCode, roomLabel: body.roomLabel, roomKind: body.roomKind, capacity: body.capacity, hasAc: body.hasAc },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'POST', '/v1/rooms/{roomCode}/bed-spaces', async c => {
    const roomCode = pathCode(c, 'roomCode');
    const body = await readBody<{ spaceCode: string; spaceLabel: string }>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const room = await tx.execute<{ room_id: string; property_id: string }>(sql`
          SELECT r.room_id::text AS room_id, u.property_id::text AS property_id FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
          WHERE r.room_code = ${roomCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)} FOR UPDATE OF r`);
        if (!room.rows[0]) throw problems.notFound();
        const { room_id: roomId, property_id: propertyId } = room.rows[0];
        const inserted = await tx.execute<{ bed_space_id: string }>(sql`
          INSERT INTO bed_space (room_id, space_code, space_label) VALUES (${roomId}, ${body.spaceCode}, ${body.spaceLabel})
          ON CONFLICT DO NOTHING RETURNING bed_space_id::text AS bed_space_id`);
        if (!inserted.rows[0]) {
          const byCode = await tx.execute(sql`SELECT 1 FROM bed_space WHERE space_code = ${body.spaceCode}`);
          if (byCode.rows.length) throw problems.duplicate('spaceCode', 'A bed space with this code already exists.');
          throw problems.duplicate('spaceLabel', 'A bed space with this label already exists in the room.');
        }
        return {
          result: { resultId: body.spaceCode, resource: 'bed_space', code: 'CREATED' },
          status: 201,
          audit: {
            action: 'BED_SPACE_CREATE', targetType: 'bed_space', targetId: body.spaceCode, propertyId: BigInt(propertyId),
            before: null, after: { spaceCode: body.spaceCode, roomCode, spaceLabel: body.spaceLabel },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'PATCH', '/v1/units/{unitCode}', async c => {
    const unitCode = pathCode(c, 'unitCode');
    const body = await readBody<{ unitCode: string }>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const unit = await tx.execute<{ unit_id: string; property_id: string }>(sql`
          SELECT u.unit_id::text AS unit_id, u.property_id::text AS property_id FROM rental_unit u
          WHERE u.unit_code = ${unitCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)} FOR UPDATE`);
        if (!unit.rows[0]) throw problems.notFound();
        if (body.unitCode === unitCode) throw problems.invalidInput('The patch does not change the unit.');
        await guarded(tx, sp => sp.execute(sql`UPDATE rental_unit SET unit_code = ${body.unitCode}, updated_at = now() WHERE unit_id = ${unit.rows[0].unit_id}`),
          pg => (pg.code === '23505' && pg.constraint === 'uq_rental_unit_code' ? problems.duplicate('unitCode', 'A unit with this code already exists.') : null));
        return {
          result: { resultId: body.unitCode, resource: 'unit', code: 'UPDATED' },
          status: 200,
          audit: {
            action: 'UNIT_UPDATE', targetType: 'rental_unit', targetId: body.unitCode, propertyId: BigInt(unit.rows[0].property_id),
            before: { unitCode }, after: { unitCode: body.unitCode },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'PATCH', '/v1/rooms/{roomCode}', async c => {
    const roomCode = pathCode(c, 'roomCode');
    const body = await readBody<PatchRoom>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<{ room_id: string; property_id: string; room_label: string; room_kind: 'studio' | 'bedroom'; capacity: number; has_ac: boolean }>(sql`
          SELECT r.room_id::text AS room_id, u.property_id::text AS property_id, r.room_label, r.room_kind, r.capacity::int AS capacity, r.has_ac
          FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
          WHERE r.room_code = ${roomCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)} FOR UPDATE OF r`);
        const current = found.rows[0];
        if (!current) throw problems.notFound();
        const before = { roomLabel: current.room_label, roomKind: current.room_kind, capacity: current.capacity, hasAc: current.has_ac };
        const next = {
          roomLabel: body.roomLabel ?? before.roomLabel, roomKind: body.roomKind ?? before.roomKind,
          capacity: body.capacity ?? before.capacity, hasAc: body.hasAc ?? before.hasAc,
        };
        if (JSON.stringify(next) === JSON.stringify(before)) throw problems.invalidInput('The patch does not change the room.');
        await guarded(tx, sp => sp.execute(sql`
          UPDATE room SET room_label = ${next.roomLabel}, room_kind = ${next.roomKind}, capacity = ${next.capacity}, has_ac = ${next.hasAc}, updated_at = now()
          WHERE room_id = ${current.room_id}`),
        pg => {
          if (pg.code === '23505' && pg.constraint === 'uq_room_unit_label') return problems.duplicate('roomLabel', 'A room with this label already exists in the unit.');
          if (pg.code === '23514' && pg.message?.startsWith('FR-001 capacity')) return capacityExceeded();
          return null;
        });
        return {
          result: { resultId: roomCode, resource: 'room', code: 'UPDATED' },
          status: 200,
          audit: { action: 'ROOM_UPDATE', targetType: 'room', targetId: roomCode, propertyId: BigInt(current.property_id), before, after: next },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });

  mount(app, deps, 'PATCH', '/v1/bed-spaces/{spaceCode}', async c => {
    const spaceCode = pathCode(c, 'spaceCode');
    const body = await readBody<{ spaceLabel: string }>(c);
    const actor = c.get('actor');
    const out = await runIdempotent(deps.database, {
      actor, method: c.req.method, path: c.req.path, key: c.get('idempotencyKey'), body,
      execute: async tx => {
        const found = await tx.execute<{ bed_space_id: string; property_id: string; space_label: string }>(sql`
          SELECT b.bed_space_id::text AS bed_space_id, u.property_id::text AS property_id, b.space_label
          FROM bed_space b JOIN room r ON r.room_id = b.room_id JOIN rental_unit u ON u.unit_id = r.unit_id
          WHERE b.space_code = ${spaceCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)} FOR UPDATE OF b`);
        const current = found.rows[0];
        if (!current) throw problems.notFound();
        if (body.spaceLabel === current.space_label) throw problems.invalidInput('The patch does not change the bed space.');
        await guarded(tx, sp => sp.execute(sql`UPDATE bed_space SET space_label = ${body.spaceLabel}, updated_at = now() WHERE bed_space_id = ${current.bed_space_id}`),
          pg => (pg.code === '23505' && pg.constraint === 'uq_bed_space_room_label' ? problems.duplicate('spaceLabel', 'A bed space with this label already exists in the room.') : null));
        return {
          result: { resultId: spaceCode, resource: 'bed_space', code: 'UPDATED' },
          status: 200,
          audit: {
            action: 'BED_SPACE_UPDATE', targetType: 'bed_space', targetId: spaceCode, propertyId: BigInt(current.property_id),
            before: { spaceLabel: current.space_label }, after: { spaceLabel: body.spaceLabel },
          },
        } satisfies MutationOutcome;
      },
    });
    return respond(c, out.body, out.status);
  });
}
