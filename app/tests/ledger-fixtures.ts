// Synthetic Ledger fixtures written through the superuser fixture pool. The
// database guards (capacity, overlap, rate match, payment and deposit guards)
// still run on every insert.
import type pg from 'pg';

export async function rows(fixtures: pg.Pool, sqlText: string, params: unknown[] = []) {
  return (await fixtures.query(sqlText, params)).rows;
}

/** One unit with one room (capacity 4) and beds B1..B4 under a property. */
export async function space(fixtures: pg.Pool, property: string, unitCode: string): Promise<void> {
  await rows(fixtures, `INSERT INTO rental_unit(property_id,unit_code) SELECT property_id,$2 FROM property WHERE property_code=$1`, [property, unitCode]);
  await rows(fixtures, `INSERT INTO room(unit_id,room_code,room_label,room_kind,capacity) SELECT unit_id,$1||'-R1','Room 1','bedroom',4 FROM rental_unit WHERE unit_code=$1`, [unitCode]);
  await rows(fixtures, `INSERT INTO bed_space(room_id,space_code,space_label) SELECT room_id,$1||'-R1-B'||n,'B'||n FROM room, generate_series(1,4) n WHERE room_code=$1||'-R1'`, [unitCode]);
}

/** A tenant, a bed rate and a stay on the given bed: open-ended and active, or ended at upperSql. */
export async function tenancy(fixtures: pg.Pool, code: string, spaceCode: string, lowerSql = `current_date - 60`, tenantCode = `T-${code}`, upperSql: string | null = null): Promise<void> {
  const [s] = await rows(fixtures, `SELECT b.bed_space_id AS id, u.property_id FROM bed_space b JOIN room r USING(room_id) JOIN rental_unit u USING(unit_id) WHERE b.space_code=$1`, [spaceCode]);
  const existing = await rows(fixtures, `SELECT tenant_id FROM tenant WHERE tenant_code=$1`, [tenantCode]);
  const tenantId = existing[0]?.tenant_id ?? (await rows(fixtures,
    `INSERT INTO tenant(tenant_code,registration_property_id,full_name) VALUES($1,$2,'Synthetic ledger tenant') RETURNING tenant_id`, [tenantCode, s.property_id]))[0].tenant_id;
  const [r] = await rows(fixtures, `INSERT INTO rental_rate(rate_code,property_id,bed_space_id,monthly_rent) VALUES($1,$2,$3,1000) RETURNING rate_id`, [`RATE-${code}`, s.property_id, s.id]);
  await rows(fixtures, `INSERT INTO tenancy(tenancy_code,tenant_id,rate_id,bed_space_id,stay,status,closed_at)
    VALUES($1,$2,$3,$4,daterange(${lowerSql},${upperSql ?? 'NULL'},'[)'),$5,CASE WHEN $5='ended' THEN now() END)`, [code, tenantId, r.rate_id, s.id, upperSql === null ? 'active' : 'ended']);
}

/** An open billing cycle for a property. */
export async function cycle(fixtures: pg.Pool, property: string, code: string, periodStart: string, periodEnd: string, billingDate: string, dueDate: string): Promise<void> {
  await rows(fixtures, `INSERT INTO billing_cycle(property_id,cycle_code,period_start,period_end,billing_date,due_date)
    SELECT property_id,$2,$3,$4,$5,$6 FROM property WHERE property_code=$1`, [property, code, periodStart, periodEnd, billingDate, dueDate]);
}

/** A bill with the given money lines (amounts in pesos as numeric text). */
export async function bill(fixtures: pg.Pool, number: string, cycleCode: string, tenancyCode: string, issueDate: string, dueDate: string,
  lines: { key: string; kind: 'rent' | 'adjustment'; description: string; amount: string }[], kind: 'regular' | 'final' = 'regular'): Promise<void> {
  const [b] = await rows(fixtures, `INSERT INTO bill(bill_number,cycle_id,tenancy_id,kind,issue_date,due_date)
    SELECT $1,c.cycle_id,t.tenancy_id,$4,$5,$6 FROM billing_cycle c, tenancy t WHERE c.cycle_code=$2 AND t.tenancy_code=$3 RETURNING bill_id`,
  [number, cycleCode, tenancyCode, kind, issueDate, dueDate]);
  for (const l of lines) {
    await rows(fixtures, `INSERT INTO bill_item(bill_id,item_key,kind,description,amount) VALUES($1,$2,$3,$4,$5)`, [b.bill_id, l.key, l.kind, l.description, l.amount]);
  }
}

/** A payment row with an explicit paid_at (guard_payment still checks the remaining due). */
export async function payment(fixtures: pg.Pool, billNumber: string, reference: string, amount: string, paidAt: string): Promise<void> {
  await rows(fixtures, `INSERT INTO payment(bill_id,amount,transaction_reference,paid_at) SELECT bill_id,$2,$3,$4 FROM bill WHERE bill_number=$1`, [billNumber, amount, reference, paidAt]);
}
