import { useTenancies } from './queries';

/** Reuse the scoped All stays cache; names never require a per-row read. */
export function useTenancyNames() {
  const stays = useTenancies('all');
  return new Map((stays.data ?? []).map(stay => [stay.tenancyCode, stay.tenantName]));
}
