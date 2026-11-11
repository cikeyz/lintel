import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectCreditBill } from './payment-fixture.mjs';
const stay = (tenancyCode, status = 'active') => ({ tenancyCode, status });
const bill = (billNumber, tenancyCode, balanceCentavos = 0, kind = 'regular') => ({ billNumber, tenancyCode, balanceCentavos, kind });

test('TC-FR-003-WEB-14 selects the only outstanding bill, leaving existing credit consumption covered by the domain suite', () => {
  const rows = [bill('OLD', 'STAY', 100), bill('LATER', 'STAY', 200)];
  assert.equal(selectCreditBill(rows, [stay('STAY')]), undefined);
  const settledEarlier = { ...rows[0], balanceCentavos: 0 };
  assert.equal(selectCreditBill([settledEarlier, rows[1]], [stay('STAY')]), rows[1]);
});
test('TC-FR-003-WEB-14 checks final bills too and excludes ended stays', () => {
  const rows = [bill('OLD', 'STAY'), bill('FINAL', 'STAY', 50, 'final'), bill('ENDED', 'OLD-STAY', 100)];
  assert.equal(selectCreditBill(rows, [stay('STAY'), stay('OLD-STAY', 'ended')]), undefined);
});
test('TC-FR-003-WEB-14 permits a paid bill on an active stay under ADR0021 and prefers a positive balance', () => {
  const paid = bill('PAID', 'A');
  const owed = bill('OWED', 'B', 500);
  assert.equal(selectCreditBill([paid], [stay('A')]), paid);
  assert.equal(selectCreditBill([paid, owed], [stay('A'), stay('B')]), owed);
});
