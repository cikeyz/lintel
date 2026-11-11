import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import { allPages, LIMIT } from './queries';
import type { Asset } from './types';

/** Staff-only callers; the API scopes the list. Failure leaves each public code readable. */
export function useAssetNames() {
  return useQuery({
    queryKey: ['asset-names'],
    queryFn: async () => new Map((await allPages<Asset>(page => api.get('/v1/assets', 'AssetPage', { page, limit: LIMIT }))).map(a => [a.assetCode, a.description.trim() || a.assetCode])),
  });
}
