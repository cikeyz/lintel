// Resolve a contract SpaceRef (unit, room or bed by public code) to its private
// row keys under the caller's staff scope (BR-AUTH-03/05, wire-rules.md:
// secondary body ids are scoped like path ids). The staff predicate runs in the
// same statement as the lookup; an unknown or out-of-scope code is the same 404.
import { sql } from 'drizzle-orm';
import type { Executor } from '../core/db.ts';
import { problems } from '../core/problem.ts';
import { staffPropertyPredicate, type Actor } from '../core/scope.ts';

export type SpaceRef =
  | { kind: 'unit'; unitCode: string }
  | { kind: 'room'; roomCode: string }
  | { kind: 'bed'; spaceCode: string };

export interface ResolvedSpace {
  propertyId: string;
  unitId: string;
  /** Exactly one of the three legs below is set, matching the requested grain. */
  unitLeg: string | null;
  roomLeg: string | null;
  bedLeg: string | null;
}

export async function resolveSpace(executor: Executor, actor: Actor, ref: SpaceRef): Promise<ResolvedSpace> {
  type Row = { property_id: string; unit_id: string; room_id: string | null; bed_space_id: string | null };
  let rows;
  if (ref.kind === 'unit') {
    rows = await executor.execute<Row>(sql`
      SELECT u.property_id::text AS property_id, u.unit_id::text AS unit_id, NULL::text AS room_id, NULL::text AS bed_space_id
      FROM rental_unit u WHERE u.unit_code = ${ref.unitCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
  } else if (ref.kind === 'room') {
    rows = await executor.execute<Row>(sql`
      SELECT u.property_id::text AS property_id, u.unit_id::text AS unit_id, r.room_id::text AS room_id, NULL::text AS bed_space_id
      FROM room r JOIN rental_unit u ON u.unit_id = r.unit_id
      WHERE r.room_code = ${ref.roomCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
  } else {
    rows = await executor.execute<Row>(sql`
      SELECT u.property_id::text AS property_id, u.unit_id::text AS unit_id, r.room_id::text AS room_id, b.bed_space_id::text AS bed_space_id
      FROM bed_space b JOIN room r ON r.room_id = b.room_id JOIN rental_unit u ON u.unit_id = r.unit_id
      WHERE b.space_code = ${ref.spaceCode} AND ${staffPropertyPredicate(actor, sql`u.property_id`)}`);
  }
  const row = rows.rows[0];
  if (!row) throw problems.notFound();
  return {
    propertyId: row.property_id,
    unitId: row.unit_id,
    unitLeg: ref.kind === 'unit' ? row.unit_id : null,
    roomLeg: ref.kind === 'room' ? row.room_id : null,
    bedLeg: ref.kind === 'bed' ? row.bed_space_id : null,
  };
}

/** Integer centavos to a NUMERIC(12,2) SQL value without floating point (BR-UTIL-04). */
export function money(centavos: number) {
  return sql`(${String(centavos)}::numeric / 100)`;
}
