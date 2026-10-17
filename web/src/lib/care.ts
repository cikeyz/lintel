// Plain words for the Upkeep enums the inspection screens show (contracts/openapi.yaml).
import type { DamageReport, Inspection } from '../api/types';

export const INSPECTION_KIND: Record<Inspection['kind'], string> = { move_in: 'Move-in', move_out: 'Move-out' };
export const INSPECTION_STATUS: Record<Inspection['status'], string> = { pending: 'Pending', performed: 'Performed' };

export const CLASSIFICATION: Record<DamageReport['classification'], string> = {
  tenant_caused: 'Tenant-caused',
  normal_wear: 'Normal wear',
  existing_damage: 'Existing damage',
  undetermined: 'Not yet classified',
};

export const REPORT_STATUS: Record<DamageReport['status'], string> = {
  REPORTED: 'Reported',
  VERIFIED: 'Verified',
  FOR_REPAIR: 'For repair',
  REPAIRED: 'Repaired',
  CLOSED: 'Closed',
};

/**
 * Reports a verified charge may link (ADR0023 D1): verified (verifiedBy set), tenant-caused,
 * filed on this inspection and its stay. The server checks the same again on POST.
 */
export function chargeableReports(reports: DamageReport[], inspection: Inspection): DamageReport[] {
  return reports.filter(
    r => r.inspectionCode === inspection.inspectionCode && r.tenancyCode === inspection.tenancyCode && r.classification === 'tenant_caused' && r.verifiedBy !== null,
  );
}

/** Evidence reference text, one per line or comma separated, to the list sent as evidenceRefs. */
export function splitRefs(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map(s => s.trim())
    .filter(Boolean);
}

export const EVIDENCE_REF = /^EV-[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
export const PUBLIC_CODE = /^[A-Z][A-Z0-9-]*$/;

/** A free-text condition state as written ("good", "damaged"), with a capital first letter for display. */
export function conditionText(state: string): string {
  return state.charAt(0).toUpperCase() + state.slice(1);
}
