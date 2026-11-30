import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { is, getTableName } from 'drizzle-orm';
import { PgTable, PgView, getTableConfig, getViewConfig, type AnyPgColumn } from 'drizzle-orm/pg-core';
import * as schema from '../schema.ts';

// Read-only native metadata; migrations never run through drizzle-kit push/generate.
const result = spawnSync('python', ['cli.py', 'catalog'], {
  cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8', maxBuffer: 2_000_000,
});
let stdout = result.stdout;
if (result.status !== 0) {
  if (process.env.CATALOG_JSON && fs.existsSync(process.env.CATALOG_JSON)) {
    stdout = fs.readFileSync(process.env.CATALOG_JSON, 'utf8');
  } else {
    console.error('Native catalog read failed. Set an explicit unpooled PG16 target or test container.');
    process.exit(1);
  }
}
type NativeColumn = { table_name: string; kind: string; column_name: string; type: string; nullable: boolean; identity: string; has_default: boolean };
type Constraint = { table_name: string; name: string; kind: string; columns: string[]; ref_table: string | null; ref_columns: string[]; delete_action: string; update_action: string };
type Index = { table_name: string; name: string; unique: boolean; method: string; predicate: string | null };
const native = JSON.parse(stdout) as { columns: NativeColumn[]; constraints: Constraint[]; indexes: Index[] };
const errors: string[] = [];
const columns = new Map(native.columns.map(c => [`${c.table_name}.${c.column_name}`, c]));
const constraints = new Map(native.constraints.map(c => [c.name, c]));
const indexes = new Map(native.indexes.map(c => [c.name, c]));
const seenColumns = new Set<string>();
const seenConstraints = new Set<string>();
const seenIndexes = new Set<string>();
const normalize = (type: string) => type.toLowerCase().replace(/\s*,\s*/g, ',').replace('bigserial', 'bigint');
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function column(table: string, col: AnyPgColumn, kind: 'r' | 'v') {
  const key = `${table}.${col.name}`;
  seenColumns.add(key);
  const found = columns.get(key);
  if (!found || found.kind !== kind || normalize(found.type) !== normalize(col.getSQLType()) || found.nullable === col.notNull) {
    errors.push(`column type/nullability: ${key}`);
  } else if (kind === 'r' && (found.has_default !== col.hasDefault || found.identity !== (col.generatedIdentity ? (col.generatedIdentity.type === 'always' ? 'a' : 'd') : ''))) {
    errors.push(`column default/identity: ${key}`);
  }
}

let tables = 0, views = 0;
for (const value of Object.values(schema)) {
  if (is(value, PgTable)) {
    tables++;
    const config = getTableConfig(value);
    for (const col of config.columns) column(config.name, col, 'r');
    for (const [kind, list] of [['p', config.primaryKeys], ['u', config.uniqueConstraints]] as const) {
      for (const key of list) {
        const name = key.getName()!;
        seenConstraints.add(name);
        const found = constraints.get(name);
        if (!found || found.table_name !== config.name || found.kind !== kind || !same(found.columns, key.columns.map(c => c.name))) errors.push(`key: ${name}`);
      }
    }
    for (const key of config.foreignKeys) {
      const name = key.getName(), ref = key.reference();
      seenConstraints.add(name);
      const found = constraints.get(name);
      if (!found || found.kind !== 'f' || found.table_name !== config.name || found.ref_table !== getTableName(ref.foreignTable)
        || !same(found.columns, ref.columns.map(c => c.name)) || !same(found.ref_columns, ref.foreignColumns.map(c => c.name))
        || found.delete_action !== (key.onDelete === 'cascade' ? 'c' : 'r') || found.update_action !== 'c') errors.push(`foreign key: ${name}`);
    }
    for (const check of config.checks) {
      seenConstraints.add(check.name);
      const found = constraints.get(check.name);
      if (!found || found.kind !== 'c' || found.table_name !== config.name) errors.push(`check inventory: ${check.name}`);
    }
    for (const index of config.indexes) {
      const name = index.config.name!;
      seenIndexes.add(name);
      const found = indexes.get(name);
      if (!found || found.table_name !== config.name || found.unique !== index.config.unique
        || found.method !== (index.config.method ?? 'btree') || (found.predicate !== null) !== !!index.config.where) errors.push(`index inventory: ${name}`);
    }
  } else if (is(value, PgView)) {
    views++;
    const config = getViewConfig(value);
    if (!config.isExisting) errors.push(`view must be SQL-owned: ${config.name}`);
    for (const col of Object.values(config.selectedFields)) column(config.name, col as AnyPgColumn, 'v');
  }
}
for (const key of columns.keys()) if (!seenColumns.has(key)) errors.push(`unmirrored column: ${key}`);
const exclusions = new Map([['ex_no_overlap_bed','bed_space_id'], ['ex_no_overlap_room','room_id'], ['ex_no_overlap_unit','unit_id']]);
for (const [name, target] of exclusions) {
  const found = constraints.get(name);
  if (!found || found.kind !== 'x' || found.table_name !== 'tenancy' || !same(found.columns, [target,'stay'])) errors.push(`SQL-owned exclusion: ${name}`);
}
// Constraint triggers are trigger behavior, not table constraints, so Drizzle cannot mirror them; each is listed by name.
const sqlOwnedTriggers = new Map([['check_transfer_pair', 'occupancy_history'], ['check_cycle_reversal_offsets', 'billing_cycle']]);
for (const [name, table] of sqlOwnedTriggers) {
  const found = constraints.get(name);
  if (!found || found.kind !== 't' || found.table_name !== table) errors.push(`SQL-owned constraint trigger: ${name}`);
}
for (const c of native.constraints) if (!seenConstraints.has(c.name) && !exclusions.has(c.name) && !sqlOwnedTriggers.has(c.name)) errors.push(`unmirrored constraint: ${c.name}`);
for (const i of native.indexes) if (!constraints.has(i.name) && !seenIndexes.has(i.name)) errors.push(`unmirrored index: ${i.name}`);
console.log(JSON.stringify({tables, tableColumns: native.columns.filter(c => c.kind === 'r').length, views,
  foreignKeys: native.constraints.filter(c => c.kind === 'f').length, checks: native.constraints.filter(c => c.kind === 'c').length,
  sqlOwnedExclusions: exclusions.size, sqlOwnedConstraintTriggers: sqlOwnedTriggers.size, explicitIndexes: seenIndexes.size, mismatches: errors,
  limits: 'Compares types, nullability, default presence, identities, key columns/actions, and check/index inventory. Native PG16 tests exercise selected behavior; SQL expression equivalence and exhaustive trigger/index semantics are not checked.'}, null, 2));
if (errors.length) process.exit(1);
