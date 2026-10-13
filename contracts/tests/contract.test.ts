import { describe, it, expect } from 'vitest';
import { schemas } from '../zod/index.ts';
import { loadContract, checkContract } from '../scripts/check-contract.ts';

describe('requirement-backed contract regression checks', () => {
  it('TC-FR-004-01 rejects fractional and overflowing centavos', () => {
    expect(schemas.MoneyCentavos.safeParse(50000).success).toBe(true);
    expect(schemas.MoneyCentavos.safeParse(50000.5).success).toBe(false);
    expect(schemas.MoneyCentavos.safeParse(1000000000000).success).toBe(false);
  });
  it('TC-FR-008-01 rejects the retired maintenance/service roles', () => {
    expect(schemas.Role.safeParse('tenant').success).toBe(true);
    expect(schemas.Role.safeParse('maintenance').success).toBe(false);
    expect(schemas.Role.safeParse('service').success).toBe(false);
  });
  it('TC-FR-010-01 prevents reporter-supplied verification fields', () => {
    const report = { unitCode: 'U-1205', issueCategoryCode: 'CAT-PLUMBING', description: 'Synthetic fixture issue' };
    expect(schemas.CreateDamageReport.safeParse(report).success).toBe(true);
    expect(schemas.CreateDamageReport.safeParse({ ...report, classification: 'tenant_caused' }).success).toBe(false);
    expect(schemas.CreateDamageReport.safeParse({ ...report, verifiedBy: '00000000-0000-4000-8000-000000000001' }).success).toBe(false);
  });
  it('TC-FR-002-01 encodes exactly one requested space grain', () => {
    expect(schemas.SpaceRef.safeParse({ kind: 'bed', spaceCode: 'U-1205-BR1-B1' }).success).toBe(true);
    expect(schemas.SpaceRef.safeParse({ kind: 'bed', spaceCode: 'U-1205-BR1-B1', roomCode: 'U-1205-BR1' }).success).toBe(false);
  });
  it('TC-FR-014-01 cannot store overdue as a task status', () => {
    expect(schemas.TaskStatus.safeParse('pending').success).toBe(true);
    expect(schemas.TaskStatus.safeParse('overdue').success).toBe(false);
  });
  it('TC-FR-012-01 accepts opaque evidence refs and rejects URLs/paths', () => {
    expect(schemas.EvidenceRef.safeParse('EV-00000000-0000-4000-8000-000000000001').success).toBe(true);
    expect(schemas.EvidenceRef.safeParse('https://untrusted.invalid/photo').success).toBe(false);
    expect(schemas.EvidenceRef.safeParse('../../.env').success).toBe(false);
  });
  it('TC-NFR-API-002-01 requires the violated rule on a 422 problem', () => {
    const problem = { type: 'about:blank', title: 'Unprocessable', status: 422, detail: 'Synthetic rule failure', instance: '/v1/payments', code: 'UNPROCESSABLE', retryable: false };
    expect(schemas.Problem.safeParse(problem).success).toBe(false);
    expect(schemas.Problem.safeParse({ ...problem, rule: 'FR-003' }).success).toBe(true);
  });
  it('TC-FR-004-02 preserves individual-scope recipient shape', () => {
    expect(schemas.ChargeTarget.safeParse({ scope: 'individual', unitCode: 'U-1205', tenancyCode: 'TEN-1205-06' }).success).toBe(true);
    expect(schemas.ChargeTarget.safeParse({ scope: 'individual', unitCode: 'U-1205' }).success).toBe(false);
  });
  it('TC-NFR-API-001-01 checks authored schemas/routes/headers/golden fixture', () => {
    expect(checkContract(loadContract()).errors).toEqual([]);
  });
  it('TC-NFR-API-001-02 detects an independently edited YAML schema', () => {
    const document = structuredClone(loadContract());
    document.components.schemas.MoneyCentavos.maximum = 1000000000000;
    expect(checkContract(document).errors.some((s: string) => s.includes('schema drift MoneyCentavos'))).toBe(true);
  });
  it('TC-NFR-API-001-03 detects missing route and CSRF/idempotency headers', () => {
    const document = structuredClone(loadContract());
    delete document.paths['/v1/tenancies'].post;
    expect(checkContract(document).errors.some((s: string) => s.includes('method/path drift'))).toBe(true);
    const changed = structuredClone(loadContract());
    changed.paths['/v1/payments'].post.parameters = [];
    expect(checkContract(changed).errors.some((s: string) => s.includes('header drift POST /v1/payments'))).toBe(true);
  });
});
