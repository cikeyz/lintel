// TanStack Query hooks over the contract routes this UI reads.
import { useQueries, useQuery } from '@tanstack/react-query';
import { api } from './client';
import type { CreditRefund, Occupancy, Payment, Property, Statement, Unit } from './types';

const LIMIT = 100; // PageQuery maximum (contracts/zod PageQuery).

/** Read every page of an offset-paged list (Link / X-Total-Count, page and total in the body). */
async function allPages<T>(load: (page: number) => Promise<{ items: T[]; total: number }>): Promise<T[]> {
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
  bills: (status: string) => ['bills', status] as const,
  bill: (billNumber: string) => ['bill', billNumber] as const,
  payments: (billNumber: string) => ['payments', billNumber] as const,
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
  return useQuery({ queryKey: billingKeys.statement(billNumber), queryFn: () => api.get(`/v1/statements/${enc(billNumber)}`, 'Statement') });
}

/** Staff bill list (GET /v1/bills) with the optional derived-status filter. */
export function useBills(status: BillStatus | 'all') {
  return useQuery({
    queryKey: billingKeys.bills(status),
    queryFn: () =>
      allPages<Statement>(page => api.get('/v1/bills', 'StatementPage', { page, limit: LIMIT, status: status === 'all' ? undefined : status })),
  });
}

export function useBill(billNumber: string) {
  return useQuery({ queryKey: billingKeys.bill(billNumber), queryFn: () => api.get(`/v1/bills/${enc(billNumber)}`, 'Statement') });
}

export function usePayments(billNumber: string) {
  return useQuery({
    queryKey: billingKeys.payments(billNumber),
    queryFn: () => allPages<Payment>(page => api.get('/v1/payments', 'PaymentPage', { billId: billNumber, page, limit: LIMIT })),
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
