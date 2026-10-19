// Maintenance reads and writes for the staff maintenance screens (FR-014,
// ADR0028; app/README.md "Maintenance task writes" and "Maintenance schedule
// writes and generate"). Every write sends the CSRF token and the
// Idempotency-Key its dialog holds (one key per dialog, so a retry of the same
// attempt replays instead of writing twice; a refusal writes nothing, so the
// corrected retry may reuse it). A 403 CSRF_TOKEN (the session rotated under
// BR-AUTH-12 and the token in memory is the old one) re-reads GET /v1/auth/me
// once and sends the same request again with the same key.
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ApiProblem, api, request } from './client';
import { LIMIT, allPages, fetchUnits } from './queries';
import type { Asset, CreateMaintenanceSchedule, MaintenanceSchedule, MaintenanceTask, MutationResult, PatchMaintenanceSchedule } from './types';
import { useSession } from '../session/session';

const enc = encodeURIComponent;

/** MaintenanceQuery code filters (propertyCode, assetCode), narrowed after scope by the server. */
export interface MaintenanceFilters {
  propertyCode?: string;
  assetCode?: string;
}

export const maintenanceKeys = {
  tasks: (f: MaintenanceFilters) => ['maintenance-tasks', f.propertyCode ?? '', f.assetCode ?? '', 'list'] as const,
  schedules: (f: MaintenanceFilters) => ['maintenance-schedules', f.propertyCode ?? '', f.assetCode ?? ''] as const,
  propertyAssets: (propertyCode: string) => ['property-assets', propertyCode] as const,
};

/** Tasks in scope (GET /v1/maintenance-tasks), every page, by due date then creation (the server's order). */
export function useMaintenanceTaskList(filters: MaintenanceFilters) {
  return useQuery({
    queryKey: maintenanceKeys.tasks(filters),
    queryFn: () => allPages<MaintenanceTask>(page => api.get('/v1/maintenance-tasks', 'MaintenanceTaskPage', { ...filters, page, limit: LIMIT })),
  });
}

/** Schedules in scope (GET /v1/maintenance-schedules), every page, in creation order. */
export function useMaintenanceSchedules(filters: MaintenanceFilters) {
  return useQuery({
    queryKey: maintenanceKeys.schedules(filters),
    queryFn: () => allPages<MaintenanceSchedule>(page => api.get('/v1/maintenance-schedules', 'MaintenanceSchedulePage', { ...filters, page, limit: LIMIT })),
  });
}

/**
 * Assets of one property for the new-schedule asset choice. AssetQuery filters by unit only,
 * so the property's units are read first and then each unit's assets (GET /v1/assets?unitCode).
 */
export function usePropertyAssets(propertyCode: string | undefined) {
  return useQuery({
    queryKey: maintenanceKeys.propertyAssets(propertyCode ?? ''),
    queryFn: async () => {
      const units = await fetchUnits(propertyCode as string);
      const lists = await Promise.all(units.map(u => allPages<Asset>(page => api.get('/v1/assets', 'AssetPage', { unitCode: u.unitCode, page, limit: LIMIT }))));
      return lists.flat();
    },
    enabled: !!propertyCode,
  });
}

/** Send a write; on a 403 CSRF_TOKEN re-read the session's CSRF token once and send it again (same Idempotency-Key). */
export async function withCsrfRetry<T>(send: () => Promise<T>): Promise<T> {
  try {
    return await send();
  } catch (error) {
    if (!(error instanceof ApiProblem) || error.code !== 'CSRF_TOKEN') throw error;
    const me = await api.get('/v1/auth/me', 'Me');
    useSession.getState().signedIn(me);
    return send();
  }
}

/** After any maintenance write: the task lists (the dashboard's too), the schedules and the dashboard counts. */
export function refreshMaintenance(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['maintenance-tasks'] }),
    queryClient.invalidateQueries({ queryKey: ['maintenance-schedules'] }),
    queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
  ]);
}

function useMaintenanceWrite<V>(send: (vars: V) => Promise<MutationResult>, refreshOnRefusal = false) {
  const queryClient = useQueryClient();
  return useMutation<MutationResult, ApiProblem, V>({
    mutationFn: vars => withCsrfRetry(() => send(vars)),
    onSuccess: () => refreshMaintenance(queryClient),
    // A state refusal (422) or a duplicate (409) means the page is behind the server: read it again.
    onError: async problem => {
      if (refreshOnRefusal && (problem.code === 'UNPROCESSABLE' || problem.code === 'DUPLICATE_RESOURCE' || problem.code === 'NOT_FOUND')) await refreshMaintenance(queryClient);
    },
  });
}

/** POST /v1/maintenance-tasks/{taskCode}/complete (no body; ADR0028 D8). */
export function useCompleteTask(idempotencyKey: string) {
  return useMaintenanceWrite<string>(taskCode => api.post(`/v1/maintenance-tasks/${enc(taskCode)}/complete`, 'MutationResult', undefined, idempotencyKey), true);
}

/** POST /v1/maintenance-schedules/{scheduleCode}/generate (no body; ADR0028 D6). resultId is the new task code. */
export function useGenerateTask(idempotencyKey: string) {
  return useMaintenanceWrite<string>(scheduleCode => api.post(`/v1/maintenance-schedules/${enc(scheduleCode)}/generate`, 'MutationResult', undefined, idempotencyKey), true);
}

/** POST /v1/maintenance-schedules (ADR0028 D4). */
export function useCreateSchedule(idempotencyKey: string) {
  return useMaintenanceWrite<CreateMaintenanceSchedule>(body => api.post('/v1/maintenance-schedules', 'MutationResult', body, idempotencyKey));
}

/** PATCH /v1/maintenance-schedules/{scheduleCode} with only the changed fields (ADR0028 D5). */
export function usePatchSchedule(idempotencyKey: string) {
  return useMaintenanceWrite<{ scheduleCode: string; patch: PatchMaintenanceSchedule }>(
    ({ scheduleCode, patch }) => request('PATCH', `/v1/maintenance-schedules/${enc(scheduleCode)}`, 'MutationResult', { body: patch, idempotencyKey }),
    true,
  );
}
