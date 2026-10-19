// Screenshot fixture for the staff maintenance screens, on a DISPOSABLE
// database built from the four seeds after seed-accounts.ts, with the API
// running. 002_extra_demo already holds SCHED-EXTRA-01 (30 days, next due
// 2026-09-29) and its pending task TASK-EXTRA-01. Signed in as ui.landlord,
// this adds through the ADR0028 routes (nothing in SQL):
//   1. schedule SCHED-UI-AC-1205 on ASSET-U-1205-BR1-B1, 90 days, next due
//      2026-11-05 (POST /v1/maintenance-schedules);
//   2. the hand-made task TASK-UI-ADHOC-01 on ASSET-U-1205-BR1-B2, due
//      2026-10-24, with no schedule (POST /v1/maintenance-tasks).
// A rerun answers 409 DUPLICATE_RESOURCE for each and changes nothing.
// Never run against a shared or graded database.
// Usage: LINTEL_UI_PASSWORD=... [LINTEL_API_URL=...] [APP_ORIGIN=...] app/node_modules/.bin/tsx web/e2e/seed-maintenance.ts
import { signIn } from './api-session.ts';

const staff = await signIn('ui.landlord@example.test');
const writes: [string, unknown][] = [
  ['/v1/maintenance-schedules', { scheduleCode: 'SCHED-UI-AC-1205', assetCode: 'ASSET-U-1205-BR1-B1', intervalDays: 90, nextDueDate: '2026-11-05' }],
  ['/v1/maintenance-tasks', { taskCode: 'TASK-UI-ADHOC-01', scheduleCode: null, assetCode: 'ASSET-U-1205-BR1-B2', dueDate: '2026-10-24' }],
];
for (const [path, body] of writes) {
  const res = await staff.post(path, body);
  if (res.status !== 201 && !(res.status === 409 && (res.body as { code?: string })?.code === 'DUPLICATE_RESOURCE')) {
    throw new Error(`POST ${path} answered ${res.status} ${JSON.stringify(res.body)}`);
  }
}
console.log(JSON.stringify({ fixture: 'maintenance', ready: true }));
