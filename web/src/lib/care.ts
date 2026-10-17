// Plain words for the Upkeep enums the inspection screens show (contracts/openapi.yaml).
import type { Asset, DamageReport, Inspection } from '../api/types';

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

/** The space a stay occupies, resolved to its unit and, for a room or bed stay, its room and bed. */
export interface StayLeg {
  unitCode: string;
  roomCode: string | null;
  spaceCode: string | null;
}

/**
 * Assets an inspection's checklist must cover (ADR0024 D3): the lintel_guard_inspection
 * rule of migration 008, read from the asset list. A unit stay covers the unit; a room
 * stay unit-level items and its room; a bed stay unit-level items, its room's room-level
 * items and its own bed. Only assets registered at or before the request and not retired
 * by then count. The server checks the same rule again when the inspection is performed.
 */
export function applicableAssets(assets: Asset[], leg: StayLeg, requestedAt: string): Asset[] {
  const at = Date.parse(requestedAt);
  return assets.filter(a => {
    if (a.unitCode !== leg.unitCode) return false;
    if (Date.parse(a.createdAt) > at) return false;
    if (a.retiredAt !== null && Date.parse(a.retiredAt) <= at) return false;
    if (leg.roomCode === null) return true;
    if (a.roomCode !== null && a.roomCode !== leg.roomCode) return false;
    if (leg.spaceCode !== null && a.spaceCode !== null && a.spaceCode !== leg.spaceCode) return false;
    return true;
  });
}

/** The condition code the web gives an asset's record on an inspection (ADR0024 D10): one per asset, so a retry cannot add a second. */
export function conditionCodeFor(inspectionCode: string, assetCode: string): string {
  return `COND-${inspectionCode}-${assetCode}`;
}
