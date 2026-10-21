// TanStack Query hooks over the contract routes this UI reads.
import { useQueries, useQuery } from '@tanstack/react-query';
import { ApiProblem, api } from './client';
import type { StayLeg } from '../lib/care';
import type { Asset, ConditionRecord, CreditRefund, DamageReport, DepositSettlement, Inspection, MaintenanceTask, Occupancy, Payment, Property, Statement, Tenancy, Unit } from './types';

export const LIMIT = 100; // PageQuery maximum (contracts/zod PageQuery).

/** Read every page of an offset-paged list (Link / X-Total-Count, page and total in the body). */
export async function allPages<T>(load: (page: number) => Promise<{ items: T[]; total: number }>): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page += 1) {
    const res = await load(page);
    items.push(...res.items);
    if (items.length >= res.total || res.items.length === 0) return items;
  }
}

const enc = encodeURIComponent;

export const keys = {
  properties: ['properties'] as const,
  property: (code: string) => ['property', code] as const,
  units: (code: string) => ['units', code] as const,
  unit: (code: string) => ['unit', code] as const,
  occupancy: (unitCode: string) => ['occupancy', unitCode] as const,
};

export function useProperties() {
  return useQuery({
    queryKey: keys.properties,
    queryFn: () => allPages<Property>(page => api.get('/v1/properties', 'PropertyPage', { page, limit: LIMIT })),
  });
}

export function useProperty(code: string) {
  return useQuery({ queryKey: keys.property(code), queryFn: () => api.get(`/v1/properties/${enc(code)}`, 'Property'), enabled: !!code });
}

export function fetchUnits(propertyCode: string) {
  return allPages<Unit>(page => api.get(`/v1/properties/${enc(propertyCode)}/units`, 'UnitPage', { page, limit: LIMIT }));
}

export function useUnits(propertyCode: string | undefined) {
  return useQuery({ queryKey: keys.units(propertyCode ?? ''), queryFn: () => fetchUnits(propertyCode as string), enabled: !!propertyCode });
}

export function useUnit(unitCode: string) {
  return useQuery({ queryKey: keys.unit(unitCode), queryFn: () => api.get(`/v1/units/${enc(unitCode)}`, 'UnitDetail') });
}

export function fetchOccupancy(unitCode: string) {
  return allPages<Occupancy>(page => api.get('/v1/occupancy', 'OccupancyPage', { unitCode, page, limit: LIMIT }));
}

export function useOccupancy(unitCode: string) {
  return useQuery({ queryKey: keys.occupancy(unitCode), queryFn: () => fetchOccupancy(unitCode) });
}

export const billingKeys = {
  statements: ['statements'] as const,
  statement: (billNumber: string) => ['statement', billNumber] as const,
  bills: (status: string, propertyCode?: string) => ['bills', status, propertyCode ?? 'all'] as const,
  bill: (billNumber: string) => ['bill', billNumber] as const,
  payments: (billNumber: string) => ['payments', billNumber] as const,
  myPayments: ['payments', 'mine'] as const,
  creditRefunds: (tenancyCode: string) => ['credit-refunds', tenancyCode] as const,
};

export type BillStatus = 'paid' | 'partial' | 'unpaid' | 'overdue';

/** Statements visible to the caller: a tenant's own, staff by scope (GET /v1/statements). */
export function useStatements() {
  return useQuery({
    queryKey: billingKeys.statements,
    queryFn: () => allPages<Statement>(page => api.get('/v1/statements', 'StatementPage', { page, limit: LIMIT })),
  });
}

export function useStatement(billNumber: string) {
  return useQuery({ queryKey: billingKeys.statement(billNumber), queryFn: () => api.get(`/v1/statements/${enc(billNumber)}`, 'Statement'), enabled: !!billNumber });
}

/** Staff bill list (GET /v1/bills) with the optional derived-status filter. */
/** A bill list filter: one derived status, or 'pastDue' (ADR0030 D12: balance above zero and due date before the Asia/Manila date, partly paid or not). */
export type BillFilter = BillStatus | 'pastDue' | 'all';

/** The staff bill list (GET /v1/bills), optionally one property's (propertyCode narrows after scope, contract 1.10.0). */
export function useBills(filter: BillFilter, propertyCode?: string) {
  return useQuery({
    queryKey: billingKeys.bills(filter, propertyCode),
    queryFn: () =>
      allPages<Statement>(page =>
        api.get('/v1/bills', 'StatementPage', {
          page, limit: LIMIT, propertyCode,
          status: filter === 'all' || filter === 'pastDue' ? undefined : filter,
          pastDue: filter === 'pastDue' ? 'true' : undefined,
        }),
      ),
  });
}

export function useBill(billNumber: string) {
  return useQuery({ queryKey: billingKeys.bill(billNumber), queryFn: () => api.get(`/v1/bills/${enc(billNumber)}`, 'Statement'), enabled: !!billNumber });
}

export function usePayments(billNumber: string) {
  return useQuery({
    queryKey: billingKeys.payments(billNumber),
    queryFn: () => allPages<Payment>(page => api.get('/v1/payments', 'PaymentPage', { billId: billNumber, page, limit: LIMIT })),
  });
}

/** A tenant's own payments on every bill of its stays (GET /v1/payments, tenant scope; ADR0034, contract 1.14.0). */
export function useMyPayments() {
  return useQuery({
    queryKey: billingKeys.myPayments,
    queryFn: () => allPages<Payment>(page => api.get('/v1/payments', 'PaymentPage', { page, limit: LIMIT })),
  });
}

/** Credit refunds of a stay (GET /v1/tenancies/{id}/credit-refunds; ADR0022): staff by scope, a tenant its own stays (contract 1.5.0). */
export function useCreditRefunds(tenancyCode: string, enabled: boolean) {
  return useQuery({
    queryKey: billingKeys.creditRefunds(tenancyCode),
    queryFn: () => allPages<CreditRefund>(page => api.get(`/v1/tenancies/${enc(tenancyCode)}/credit-refunds`, 'CreditRefundPage', { page, limit: LIMIT })),
    enabled,
  });
}

/** Credit refunds of several stays at once (a tenant's ended stays on the statements page), in the order given. */
export function useStaysCreditRefunds(tenancyCodes: string[]) {
  return useQueries({
    queries: tenancyCodes.map(code => ({
      queryKey: billingKeys.creditRefunds(code),
      queryFn: () => allPages<CreditRefund>(page => api.get(`/v1/tenancies/${enc(code)}/credit-refunds`, 'CreditRefundPage', { page, limit: LIMIT })),
    })),
    combine: results => ({
      data: results.every(r => r.data) ? results.flatMap(r => r.data ?? []) : undefined,
      error: results.find(r => r.error)?.error ?? null,
      isPending: results.some(r => r.isPending),
    }),
  });
}

/** CareQuery filters of GET /v1/inspections (propertyCode, tenancyCode, assetCode), narrowed after scope. */
export interface InspectionFilters {
  propertyCode?: string;
  tenancyCode?: string;
  assetCode?: string;
}

export const careKeys = {
  inspections: (f: InspectionFilters) => ['inspections', f.propertyCode ?? '', f.tenancyCode ?? '', f.assetCode ?? ''] as const,
  inspection: (code: string) => ['inspection', code] as const,
  conditionRecords: (tenancyCode: string) => ['condition-records', tenancyCode] as const,
  damageReports: (tenancyCode: string) => ['damage-reports', tenancyCode] as const,
  verifiedCharge: (inspectionCode: string) => ['verified-charge', inspectionCode] as const,
  stayAssets: (tenancyCode: string) => ['stay-assets', tenancyCode] as const,
};

/** Staff inspection list (GET /v1/inspections), every page in creation order, like the other lists. */
export function useInspections(filters: InspectionFilters, enabled = true) {
  return useQuery({
    queryKey: careKeys.inspections(filters),
    queryFn: () => allPages<Inspection>(page => api.get('/v1/inspections', 'InspectionPage', { ...filters, page, limit: LIMIT })),
    enabled,
  });
}

export function useInspection(code: string) {
  return useQuery({ queryKey: careKeys.inspection(code), queryFn: () => api.get(`/v1/inspections/${enc(code)}`, 'Inspection'), enabled: !!code });
}

/**
 * Condition records of a stay (GET /v1/condition-records?tenancyCode). CareQuery has no
 * inspectionCode filter, so the page picks the records of one inspection from the stay's list.
 */
export function useStayConditionRecords(tenancyCode: string | undefined) {
  return useQuery({
    queryKey: careKeys.conditionRecords(tenancyCode ?? ''),
    queryFn: () => allPages<ConditionRecord>(page => api.get('/v1/condition-records', 'ConditionRecordPage', { tenancyCode, page, limit: LIMIT })),
    enabled: !!tenancyCode,
  });
}

/** Damage reports of a stay (GET /v1/damage-reports?tenancyCode); no inspectionCode filter exists either. */
export function useStayDamageReports(tenancyCode: string | undefined) {
  return useQuery({
    queryKey: careKeys.damageReports(tenancyCode ?? ''),
    queryFn: () => allPages<DamageReport>(page => api.get('/v1/damage-reports', 'DamageReportPage', { tenancyCode, page, limit: LIMIT })),
    enabled: !!tenancyCode,
  });
}

/**
 * The verified charge of a move-out inspection (GET /v1/inspections/{code}/verified-charge).
 * The read answers 404 when no charge exists (ADR0020 D8); once the inspection itself has
 * resolved in scope, that 404 means "no charge yet" and is returned as null.
 */
export function useVerifiedCharge(inspectionCode: string, enabled: boolean) {
  return useQuery({
    queryKey: careKeys.verifiedCharge(inspectionCode),
    queryFn: async () => {
      try {
        return await api.get(`/v1/inspections/${enc(inspectionCode)}/verified-charge`, 'VerifiedCharge');
      } catch (error) {
        if (error instanceof ApiProblem && error.code === 'NOT_FOUND') return null;
        throw error;
      }
    },
    enabled,
  });
}

/**
 * The stay's space and the assets of its unit, for the checklist of a pending inspection
 * (ADR0024 D10). No route lists an inspection's applicable assets, so the stay's space is
 * read from GET /v1/tenancies/{id} (a bed or room resolves to its room and unit through
 * GET /v1/bed-spaces/{spaceCode} and GET /v1/rooms/{roomCode}) and the unit's assets from
 * GET /v1/assets?unitCode; lib/care applicableAssets narrows them.
 */
export function useStayAssets(tenancyCode: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: careKeys.stayAssets(tenancyCode ?? ''),
    queryFn: async (): Promise<{ leg: StayLeg; assets: Asset[] }> => {
      const stay = await api.get(`/v1/tenancies/${enc(tenancyCode as string)}`, 'Tenancy');
      let leg: StayLeg;
      if (stay.space.kind === 'unit') leg = { unitCode: stay.space.unitCode, roomCode: null, spaceCode: null };
      else {
        const spaceCode = stay.space.kind === 'bed' ? stay.space.spaceCode : null;
        const roomCode = stay.space.kind === 'room' ? stay.space.roomCode : (await api.get(`/v1/bed-spaces/${enc(spaceCode as string)}`, 'BedSpace')).roomCode;
        const room = await api.get(`/v1/rooms/${enc(roomCode)}`, 'RoomDetail');
        leg = { unitCode: room.unitCode, roomCode, spaceCode };
      }
      const assets = await allPages<Asset>(page => api.get('/v1/assets', 'AssetPage', { unitCode: leg.unitCode, page, limit: LIMIT }));
      return { leg, assets };
    },
    enabled: enabled && !!tenancyCode,
  });
}

export const ledgerKeys = {
  dashboard: (propertyCode: string) => ['dashboard', propertyCode] as const,
  maintenanceTasks: (propertyCode: string) => ['maintenance-tasks', propertyCode] as const,
  tenancy: (tenancyCode: string) => ['tenancy', tenancyCode] as const,
  deposits: (tenancyCode: string) => ['deposit-settlements', tenancyCode] as const,
  stayBills: (tenancyCode: string) => ['stay-bills', tenancyCode] as const,
  tenancies: (status: StayFilter, propertyCode?: string) => ['tenancies', status, propertyCode ?? 'all'] as const,
};

/** The Stays tabs (ADR0037 D2): Current sends status=active, Ended status=ended, All no status. */
export type StayFilter = 'current' | 'ended' | 'all';

/** Staff stay list (GET /v1/tenancies), every page in the route's order (ADR0037 D7); propertyCode narrows after scope. */
export function useTenancies(filter: StayFilter, propertyCode?: string) {
  return useQuery({
    queryKey: ledgerKeys.tenancies(filter, propertyCode),
    queryFn: () =>
      allPages<Tenancy>(page =>
        api.get('/v1/tenancies', 'TenancyPage', {
          page, limit: LIMIT, propertyCode,
          status: filter === 'current' ? 'active' : filter === 'ended' ? 'ended' : undefined,
        }),
      ),
  });
}

/** Property dashboard (GET /v1/dashboard/summary, FR-016): propertyCode is required and scoped. */
export function useDashboard(propertyCode: string | undefined) {
  return useQuery({
    queryKey: ledgerKeys.dashboard(propertyCode ?? ''),
    queryFn: () => api.get('/v1/dashboard/summary', 'Dashboard', { propertyCode }),
    enabled: !!propertyCode,
  });
}

/** Maintenance tasks of a property (GET /v1/maintenance-tasks?propertyCode); MaintenanceQuery has no status filter. */
export function useMaintenanceTasks(propertyCode: string | undefined) {
  return useQuery({
    queryKey: ledgerKeys.maintenanceTasks(propertyCode ?? ''),
    queryFn: () => allPages<MaintenanceTask>(page => api.get('/v1/maintenance-tasks', 'MaintenanceTaskPage', { propertyCode, page, limit: LIMIT })),
    enabled: !!propertyCode,
  });
}

export function useTenancy(tenancyCode: string) {
  return useQuery({ queryKey: ledgerKeys.tenancy(tenancyCode), queryFn: () => api.get(`/v1/tenancies/${enc(tenancyCode)}`, 'Tenancy'), enabled: !!tenancyCode });
}

/** Deposit entries of a stay (GET /v1/tenancies/{id}/deposit-settlements), every page in posting order. */
export function useDepositSettlements(tenancyCode: string, enabled = true) {
  return useQuery({
    queryKey: ledgerKeys.deposits(tenancyCode),
    queryFn: () => allPages<DepositSettlement>(page => api.get(`/v1/tenancies/${enc(tenancyCode)}/deposit-settlements`, 'DepositSettlementPage', { page, limit: LIMIT })),
    enabled: enabled && !!tenancyCode,
  });
}

/** Bills of one stay (GET /v1/bills?tenancyId), for the final bill a deposit apply credits. */
export function useStayBills(tenancyCode: string, enabled = true) {
  return useQuery({
    queryKey: ledgerKeys.stayBills(tenancyCode),
    queryFn: () => allPages<Statement>(page => api.get('/v1/bills', 'StatementPage', { tenancyId: tenancyCode, page, limit: LIMIT })),
    enabled: enabled && !!tenancyCode,
  });
}
