// TanStack Query hooks over the contract routes this UI reads.
import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import type { Occupancy, Property, Unit } from './types';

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
