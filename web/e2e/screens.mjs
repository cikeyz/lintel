// Critique-loop screenshots: headless Chromium against the running SPA
// (vite preview, /v1 proxied to the real API on a seeded PostgreSQL 16).
// Usage: LINTEL_UI_PASSWORD=... node e2e/screens.mjs <out-dir> [base-url]
// LINTEL_ONLY=<regex> limits the run to matching shot names; LINTEL_WAIT_MS raises the waits.
// CHROMIUM_PATH overrides the browser binary (default /usr/bin/chromium).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

// LINTEL_WAIT_MS raises every wait (default 15000) on a loaded machine.
const WAIT = Number(process.env.LINTEL_WAIT_MS ?? 15000);
const out = process.argv[2] ?? 'screens';
const base = process.argv[3] ?? 'http://127.0.0.1:4173';
const password = process.env.LINTEL_UI_PASSWORD;
if (!password) throw new Error('LINTEL_UI_PASSWORD is required');
mkdirSync(out, { recursive: true });

// LINTEL_ACCOUNTS (JSON, role to email) signs in other accounts, such as the demo seed's (app/demo/seed-demo.ts).
const ACCOUNTS = JSON.parse(process.env.LINTEL_ACCOUNTS ?? 'null') ?? { admin: 'ui.admin@example.test', landlord: 'ui.landlord@example.test', tenant: 'ui.tenant@example.test' };
const DESKTOP = [1280, 1024];
const TENANT = [1280, 1024, 375];
const ALL = [1280, 1024, 375];

// ADR0034 tenant receipt shots (tr-): one payment of the signed-in demo tenant and a bill of another tenant.
const TR_BILL = process.env.LINTEL_TR_BILL ?? 'BILL-2026-09-TEN-DEMO-01';
const TR_REF = process.env.LINTEL_TR_REF ?? 'DEMO-GCASH-0025';
const TR_OTHER_BILL = process.env.LINTEL_TR_OTHER_BILL ?? 'BILL-2026-09-TEN-DEMO-05';

// name, role (null = signed out), path, widths, ready text
const SHOTS = JSON.parse(process.env.LINTEL_SHOTS ?? 'null') ?? [
  ['sign-in', null, '/sign-in', [1280, 1024, 375], 'Sign in'],
  ['sign-in-error', null, '/sign-in#bad', [1280], 'do not match'],
  ['properties', 'landlord', '/properties', DESKTOP, 'Synthetic Lintel Property'],
  ['property-detail', 'landlord', '/properties/PROP-001', DESKTOP, 'U-1205'],
  ['unit-detail', 'landlord', '/units/U-1205', DESKTOP, 'Rooms and bed spaces'],
  ['occupancy', 'landlord', '/occupancy', DESKTOP, 'U-2104'],
  ['account-admin', 'admin', '/account', DESKTOP, 'Every property'],
  ['account-tenant', 'tenant', '/account', TENANT, 'T-0003'],
  ['not-found', 'landlord', '/units/U-9999', DESKTOP, 'Nothing with that code'],
  ['not-allowed-tenant', 'tenant', '/properties', TENANT, 'Not available'],
  ['statements', 'tenant', '/statements', TENANT, 'BILL-TEN-1205-03'],
  ['statement-detail', 'tenant', '/statements/BILL-TEN-1205-03', TENANT, 'Lines and totals'],
  ['statement-not-found', 'tenant', '/statements/BILL-TEN-1205-04', [375], 'Statement not found'],
  ['bills', 'landlord', '/bills', DESKTOP, 'BILL-TEN-1205-01'],
  ['bills-overdue', 'landlord', '/bills?status=overdue', [1280], 'BILL-TEN-1205-01'],
  ['bill-detail', 'landlord', '/bills/BILL-TEN-1205-04', DESKTOP, 'Payments on this bill'],
  ['payment-dialog', 'landlord', '/bills/BILL-TEN-1205-04#pay-open', DESKTOP, 'Still due on this bill'],
  // Contract 1.3.0 (ADR0021): an amount above the remaining due is accepted; the excess becomes credit.
  ['payment-over', 'landlord', '/bills/BILL-TEN-1205-04#pay-hint-6,000.00', DESKTOP, 'It will be carried forward as credit'],
  ['payment-credit', 'landlord', '/bills/BILL-TEN-1205-04#pay-submit-6,000.00', [1280], 'carried forward as credit to the next bill.'],
  ['bill-credit-forwarded', 'landlord', '/bills/BILL-TEN-1205-04', DESKTOP, 'Carried forward as credit'],
  ['payment-nothing-due', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-01#pay-hint-200.00', [1280], 'Nothing is due on this bill'],
  ['payment-credit-final', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-01#pay-submit-200.00', [1280], 'carried forward as credit to the next bill.'],
  ['bill-credit-applied', 'landlord', '/bills/BILL-TEN-1205-01', DESKTOP, 'Credit applied'],
  ['payment-credit-tenant', 'landlord', '/bills/BILL-TEN-1205-03#pay-submit-5,800.00', [1280], 'carried forward as credit to the next bill.'],
  ['statement-credit', 'tenant', '/statements/BILL-TEN-1205-03', TENANT, 'Carried forward as credit'],
  // Contract 1.4.0 (ADR0022): credit left after a closed stay's bills and deposit settlement is a refund owed.
  // The scenario (overpayment, close, deposit refund and settlement of TEN-1205-03) is posted through the API first.
  ['statement-refund', 'tenant', '/statements/FINAL-CYC-2026-09-TEN-1205-03', TENANT, 'Refund owed to you'],
  // Contract 1.5.0: the tenant reads its own stays' refunds, owed and paid.
  ['statements-refund', 'tenant', '/statements', TENANT, 'Not paid out yet'],
  ['bill-no-refund', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-01', [1280], 'No credit refund'],
  ['bill-refund-owed', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03', DESKTOP, 'Owed to the tenant'],
  ['refund-payout-dialog', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03#refund-open', DESKTOP, 'Record refund payout'],
  ['refund-payout-missing', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03#refund-empty', [1280], 'Enter the reference of the transfer'],
  ['refund-payout-recorded', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03#refund-submit', [1280], 'Refund payout recorded'],
  ['bill-refund-paid', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03', DESKTOP, 'Paid, reference'],
  ['statement-refund-paid', 'tenant', '/statements/FINAL-CYC-2026-09-TEN-1205-03', TENANT, 'Reference UI-PAYOUT'],
  ['statements-refund-paid', 'tenant', '/statements', TENANT, 'Reference UI-PAYOUT'],
  // Staff inspections and the ADR0023 damage charge (contract 1.6.0). INSP-OUT-TEN-1205-02 is made
  // chargeable by web/e2e/seed-inspections.ts (reports filed in SQL; the condition recorded and the
  // inspection performed through the API as ui.landlord); charge-submit and charge-stale each write one charge
  // there, so each runs on a fresh copy of the database (LINTEL_ONLY selects the run).
  ['inspections', 'landlord', '/inspections', ALL, 'INSP-OUT-TEN-1205-02'],
  ['inspections-filtered', 'landlord', '/inspections?tenancyCode=TEN-1205-02', ALL, 'match these filters'],
  ['inspections-empty', 'landlord', '/inspections?assetCode=ASSET-U-9999', [1280], 'No inspections match'],
  ['inspection-move-in', 'landlord', '/inspections/INSP-IN-TEN-1205-01', ALL, 'Condition recorded'],
  ['inspections-admin', 'admin', '/inspections', [1280], 'INSP-OUT-TEN-1205-01'],
  ['inspection-charged', 'landlord', '/inspections/INSP-OUT-TEN-1205-01', ALL, 'Charged on the final bill'],
  ['inspection-ready', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, 'can be charged'],
  ['charge-dialog', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-open', ALL, 'Damage reports to charge'],
  ['charge-missing', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-empty', [1280, 375], 'Choose at least one damage report'],
  ['charge-submit', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-submit', [1280], 'Damage charge recorded'],
  ['charge-stale', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-stale', [1280], 'already recorded for this inspection'],
  ['charge-stale-narrow', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-stale', [375], 'already recorded for this inspection'],
  ['inspection-recorded', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, 'Charged on the final bill'],
  ['inspection-tenant', 'tenant', '/inspections/INSP-OUT-TEN-1205-01', TENANT, 'Not available'],
  // The ADR0024 perform write (contract 1.7.0) on the seeds' pending INSP-OUT-TEN-1205-02, run on a fresh
  // database after seed-inspections.ts --reports-only (its damage reports filed, still pending): the checklist, Record condition, Mark inspection performed, and
  // the damage charge panel that follows without a reload. cond-submit and perform-submit each write, so
  // the shots run in this order; perform-stale runs on its own fresh copy (LINTEL_ONLY selects the run).
  // A pending move-in: web/e2e/seed-move-in.ts assigns TEN-1205-07 through POST /v1/tenancies first.
  ['inspection-checklist-move-in', 'landlord', '/inspections/INSP-IN-TEN-1205-07', ALL, '0 of 1 asset recorded'],
  ['inspection-tenant-pending', 'tenant', '/inspections/INSP-IN-TEN-1205-07', TENANT, 'Not available'],
  ['inspection-checklist', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, '0 of 1 asset recorded'],
  ['condition-dialog', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#cond-open', [1280, 375], 'A recorded condition cannot be changed'],
  ['condition-missing', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#cond-empty', [1280], 'Describe the condition'],
  ['condition-submit', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#cond-submit', [1280], 'Condition recorded'],
  ['inspection-checklist-complete', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, 'has a recorded condition'],
  ['perform-dialog', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#perform-open', [1280, 375], 'becomes final'],
  ['perform-submit', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#perform-submit', [1280], 'Inspection performed'],
  ['inspection-performed', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, 'Condition at move-in and move-out'],
  ['perform-stale', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#perform-stale', [1280], 'marked performed while the page was open'],
  ['perform-stale-narrow', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#perform-stale', [375], 'marked performed while the page was open'],
  // Missing screens (web/README.md Screens): the staff dashboard, deposit entry, bill adjustment,
  // password change and the print views. Deposit, adjustment and password shots write, so they run in
  // this order on a fresh database; password-submit runs last on its own copy (it changes ui.admin's
  // password). The receipt reads OR-UI-0001 from web/e2e/seed-payment.ts.
  ['dashboard', 'landlord', '/dashboard', ALL, 'Waiting on you'],
  ['dashboard-admin', 'admin', '/dashboard', [1280], 'Occupancy by unit'],
  ['deposit-open-pool', 'landlord', '/stays/TEN-1205-02/deposit', ALL, 'Deposit entries'],
  ['deposit-settled', 'landlord', '/stays/TEN-1205-01/deposit', DESKTOP, 'This deposit is settled'],
  ['deposit-dialog', 'landlord', '/stays/TEN-1205-02/deposit#dep-open', [1280, 375], 'Posted entries cannot be edited'],
  ['deposit-over-held', 'landlord', '/stays/TEN-1205-02/deposit#dep-hint-refund-9,000.00', [1280], 'is still held. Lower the amount'],
  ['deposit-settle-early', 'landlord', '/stays/TEN-1205-02/deposit#dep-hint-settlement', [1280], 'Apply or refund it before settling'],
  ['deposit-apply-no-final', 'landlord', '/stays/TEN-1205-03/deposit#dep-hint-deposit_apply', [1280], 'still active, so it has no final bill'],
  ['deposit-apply-over-due', 'landlord', '/stays/TEN-1205-02/deposit#dep-submit-deposit_apply-100.00', [1280], 'More than what is still due on the final bill'],
  ['deposit-refund-submit', 'landlord', '/stays/TEN-1205-02/deposit#dep-submit-refund-4,000.00', [1280], 'Deposit entry posted'],
  ['deposit-settle-submit', 'landlord', '/stays/TEN-1205-02/deposit#dep-submit-settlement', [1280], 'Deposit entry posted'],
  ['deposit-after-settle', 'landlord', '/stays/TEN-1205-02/deposit', DESKTOP, 'This deposit is settled'],
  ['deposit-tenant', 'tenant', '/stays/TEN-1205-03/deposit', TENANT, 'Not available'],
  ['adjustment-dialog', 'landlord', '/bills/BILL-TEN-1205-05#adj-open', [1280, 375], 'Posted lines are never edited'],
  ['adjustment-missing', 'landlord', '/bills/BILL-TEN-1205-05#adj-empty', [1280], 'Choose whether the adjustment'],
  ['adjustment-submit', 'landlord', '/bills/BILL-TEN-1205-05#adj-submit', [1280], 'Adjustment posted'],
  ['bill-adjusted', 'landlord', '/bills/BILL-TEN-1205-05', DESKTOP, 'Synthetic meter reread'],
  ['account-password', 'landlord', '/account', DESKTOP, 'Change password'],
  ['password-mismatch', 'tenant', '/account#pw-mismatch', TENANT, 'do not match'],
  ['password-common', 'tenant', '/account#pw-common', TENANT, 'most common passwords'],
  ['password-wrong-current', 'landlord', '/account#pw-wrong', [1280], 'current password is not right'],
  ['print-statement', 'landlord', '/bills/BILL-TEN-1205-04/print', DESKTOP, 'Statement of account'],
  ['print-statement-final', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-01/print', [1280], 'Deposit applied'],
  ['print-statement-tenant', 'tenant', '/statements/BILL-TEN-1205-03/print', TENANT, 'Statement of account'],
  ['print-statement-paper', 'tenant', '/statements/BILL-TEN-1205-03/print#print-media', [1280], 'Statement of account'],
  ['receipt-80', 'landlord', '/bills/BILL-TEN-1205-04/receipts/OR-UI-0001', DESKTOP, 'Acknowledgement receipt'],
  ['receipt-80-paper', 'landlord', '/bills/BILL-TEN-1205-04/receipts/OR-UI-0001#print-media', [1280], 'Acknowledgement receipt'],
  ['receipt-a4', 'landlord', '/bills/BILL-TEN-1205-04/receipts/OR-UI-0001?paper=a4', DESKTOP, 'Acknowledgement receipt'],
  ['receipt-missing', 'landlord', '/bills/BILL-TEN-1205-04/receipts/OR-UI-9999', [1280], 'Receipt not found'],
  ['receipt-tenant', 'tenant', '/bills/BILL-TEN-1205-04/receipts/OR-UI-0001', [375], 'Not available'],
  ['password-submit', 'admin', '/account#pw-submit', [1280], 'Password changed'],
  // Staff maintenance (FR-014, ADR0028), on its own fresh database after web/e2e/seed-maintenance.ts
  // (SCHED-UI-AC-1205 and the hand-made TASK-UI-ADHOC-01 through the routes; SCHED-EXTRA-01 and
  // TASK-EXTRA-01 come from 002_extra_demo). LINTEL_ONLY='^maint-' selects the run. The read-only
  // states come first; the writes follow in this order: complete TASK-EXTRA-01 (moves SCHED-EXTRA-01
  // to 2026-10-29), generate that date while another page generates it first (409), generate
  // SCHED-UI-AC-1205, create a schedule (and a taken code, 409), generate while another page
  // deactivates the schedule (422) and complete a task another page completed first (422).
  ['maint-tasks', 'landlord', '/maintenance', ALL, 'TASK-EXTRA-01'],
  ['maint-tasks-admin', 'admin', '/maintenance?show=all', [1280], 'TASK-UI-ADHOC-01'],
  ['maint-tasks-filtered-empty', 'landlord', '/maintenance?assetCode=ASSET-U-9999', [1280], 'No tasks match'],
  ['maint-schedules', 'landlord', '/maintenance/schedules', ALL, 'SCHED-UI-AC-1205'],
  ['maint-dashboard', 'landlord', '/dashboard', ALL, 'Go to maintenance tasks'],
  ['maint-tenant', 'tenant', '/maintenance', TENANT, 'Not available'],
  ['maint-tenant-schedules', 'tenant', '/maintenance/schedules', [375], 'Not available'],
  ['maint-complete-dialog', 'landlord', '/maintenance#mt-open-TASK-EXTRA-01', [1280, 1024, 375], 'reopen it from the task list'],
  ['maint-new-dialog', 'landlord', '/maintenance/schedules#ms-new-open', [1280, 1024, 375], 'Creating it adds no task'],
  ['maint-new-missing', 'landlord', '/maintenance/schedules#ms-new-empty', [1280, 375], 'Choose the asset this schedule is for'],
  ['maint-edit-dialog', 'landlord', '/maintenance/schedules#ms-edit-open-SCHED-EXTRA-01', [1280, 1024, 375], 'Change a field to save'],
  ['maint-edit-changed', 'landlord', '/maintenance/schedules#ms-edit-change-SCHED-EXTRA-01', [1280], 'Save changes'],
  ['maint-generate-dialog', 'landlord', '/maintenance/schedules#ms-gen-open-SCHED-UI-AC-1205', [1280, 1024, 375], 'the schedule\'s next due date'],
  ['maint-complete-submit', 'landlord', '/maintenance#mt-submit-TASK-EXTRA-01', [1280], 'Task completed'],
  ['maint-tasks-done', 'landlord', '/maintenance?show=done', [1280, 1024, 375], 'TASK-EXTRA-01'],
  ['maint-generate-duplicate', 'landlord', '/maintenance/schedules#ms-gen-dup-SCHED-EXTRA-01', [1280], 'A task for this date already exists'],
  ['maint-generate-submit', 'landlord', '/maintenance/schedules#ms-gen-submit-SCHED-UI-AC-1205', [1280], 'Task generated'],
  ['maint-new-duplicate', 'landlord', '/maintenance/schedules#ms-new-dup', [1280], 'already used. Choose a different one'],
  ['maint-new-submit', 'landlord', '/maintenance/schedules#ms-new-submit', [1280], 'Schedule created'],
  ['maint-generate-inactive', 'landlord', '/maintenance/schedules#ms-gen-stale-SCHED-UI-NEW', [1280], 'This schedule is inactive'],
  ['maint-complete-stale', 'landlord', '/maintenance#mt-stale-TASK-UI-ADHOC-01', [1280], 'This task is already done'],
  ['maint-schedules-after', 'landlord', '/maintenance/schedules', [1280, 1024, 375], 'SCHED-UI-NEW'],
  ['maint-tasks-after', 'landlord', '/maintenance?show=all', [1280, 1024, 375], 'TASK-SCHED-EXTRA-01-2026-10-29'],
  // Task edit, cancel and reopen (ADR0031 D15), on its own fresh database after web/e2e/seed-maintenance.ts,
  // LINTEL_ONLY='^mx-'. mx-<edit|cancel|reopen|complete>-<open|blank|dup|submit|stale>-<taskCode>: the dialog
  // open, sent empty, sent onto a taken date (409), sent, or sent after a second page changed the task first
  // (cancel: the other page cancels; reopen: it reopens; complete: it cancels). The writes run in this order:
  // complete TASK-EXTRA-01 (SCHED-EXTRA-01 moves to 2026-10-29), generate that date, reopen TASK-EXTRA-01,
  // edit it onto 2026-10-29 (409), edit the hand-made task to 2026-10-31, cancel TASK-EXTRA-01, then the
  // three refusals after a second page wrote first.
  ['mx-tasks', 'landlord', '/maintenance', ALL, 'TASK-EXTRA-01'],
  ['mx-edit-dialog', 'landlord', '/maintenance#mx-edit-open-TASK-UI-ADHOC-01', [1280, 1024, 375], 'nothing else changes'],
  ['mx-edit-dialog-scheduled', 'landlord', '/maintenance#mx-edit-open-TASK-EXTRA-01', [1280], 'Only this task moves'],
  ['mx-cancel-dialog', 'landlord', '/maintenance#mx-cancel-open-TASK-EXTRA-01', [1280, 1024, 375], 'stays on record as cancelled'],
  ['mx-cancel-blank', 'landlord', '/maintenance#mx-cancel-blank-TASK-EXTRA-01', [1280, 375], 'Say why the task is cancelled'],
  ['mx-tasks-cancelled-empty', 'landlord', '/maintenance?show=cancelled', [1280], 'No task is cancelled'],
  ['mx-complete-submit', 'landlord', '/maintenance#mt-submit-TASK-EXTRA-01', [1280], 'Task completed'],
  ['mx-generate-submit', 'landlord', '/maintenance/schedules#ms-gen-submit-SCHED-EXTRA-01', [1280], 'Task generated'],
  ['mx-tasks-done', 'landlord', '/maintenance?show=done', [1280, 1024, 375], 'TASK-EXTRA-01'],
  ['mx-reopen-dialog', 'landlord', '/maintenance?show=done#mx-reopen-open-TASK-EXTRA-01', [1280, 1024, 375], 'returns to pending'],
  ['mx-reopen-submit', 'landlord', '/maintenance?show=done#mx-reopen-submit-TASK-EXTRA-01', [1280], 'Task reopened'],
  ['mx-edit-dup', 'landlord', '/maintenance#mx-edit-dup-TASK-EXTRA-01', [1280], 'already due on that date'],
  ['mx-edit-submit', 'landlord', '/maintenance#mx-edit-submit-TASK-UI-ADHOC-01', [1280], 'Due date changed'],
  ['mx-cancel-submit', 'landlord', '/maintenance#mx-cancel-submit-TASK-EXTRA-01', [1280], 'Task cancelled'],
  ['mx-tasks-cancelled', 'landlord', '/maintenance?show=cancelled', [1280, 1024, 375], 'Aircon replaced'],
  ['mx-cancel-stale', 'landlord', '/maintenance#mx-cancel-stale-TASK-UI-ADHOC-01', [1280], 'This task is already cancelled'],
  ['mx-reopen-stale', 'landlord', '/maintenance?show=cancelled#mx-reopen-stale-TASK-EXTRA-01', [1280], 'This task is already pending'],
  ['mx-complete-cancelled', 'landlord', '/maintenance#mx-complete-stale-TASK-SCHED-EXTRA-01-2026-10-29', [1280], 'so it cannot be completed'],
  ['mx-tasks-all-after', 'landlord', '/maintenance?show=all', [1280, 1024, 375], 'TASK-SCHED-EXTRA-01-2026-10-29'],
  ['mx-tasks-admin', 'admin', '/maintenance?show=all', [1280], 'TASK-UI-ADHOC-01'],
  ['mx-tenant', 'tenant', '/maintenance', [375], 'Not available'],
  // Dashboard billing figures (ADR0030, contract 1.10.0). On the four seeds after seed-accounts.ts,
  // seed-move-in.ts and seed-inspections.ts --reports-only (the a11y job's database), LINTEL_ONLY='^dash-'.
  ['dash-billing', 'landlord', '/dashboard', ALL, 'Waiting on you'],
  ['dash-billing-admin', 'admin', '/dashboard', DESKTOP, 'Waiting on you'],
  ['dash-billing-tenant', 'tenant', '/dashboard', [375], 'Not available'],
  // ADR0030 D12: the list the dashboard's overdue link opens (past due, one property).
  ['dash-bills-past-due', 'landlord', '/bills?pastDue=true&propertyCode=PROP-001', ALL, 'Show every property'],
  // The same screen on the demo seed (app/demo/seed-demo.ts), LINTEL_ONLY='^demo-' with LINTEL_ACCOUNTS naming
  // demo.admin, demo.landlord and demo.tenant01 and LINTEL_UI_PASSWORD the documented demo-only password.
  ['demo-dash-owed', 'landlord', '/dashboard?property=PROP-DEMO-SMP', ALL, 'Waiting on you'],
  ['demo-dash-settled', 'landlord', '/dashboard?property=PROP-DEMO-KTP', ALL, 'Waiting on you'],
  ['demo-dash-admin', 'admin', '/dashboard', DESKTOP, 'Waiting on you'],
  ['demo-bills-past-due', 'landlord', '/bills?pastDue=true&propertyCode=PROP-DEMO-SMP', ALL, 'BILL-2026-09-TEN-DEMO-02'],
  // ADR0033 (contract 1.13.0) on the demo seed: the statement's Address and Space, on screen and on paper, for the
  // tenant (demo.tenant01, a bed at PROP-DEMO-SMP) and staff (a bed at each demo property).
  ['demo-place-statement', 'tenant', '/statements/BILL-2026-09-TEN-DEMO-01', TENANT, '88 Halimbawa Street'],
  ['demo-place-statement-print', 'tenant', '/statements/BILL-2026-09-TEN-DEMO-01/print', TENANT, '88 Halimbawa Street'],
  ['demo-place-bill', 'landlord', '/bills/BILL-2026-09-TEN-DEMO-01', ALL, '88 Halimbawa Street'],
  ['demo-place-bill-ktp', 'landlord', '/bills/BILL-2026-09-TEN-DEMO-10', DESKTOP, '1 Kunwari Avenue'],
  ['demo-place-bill-print', 'landlord', '/bills/BILL-2026-09-TEN-DEMO-01/print', ALL, '88 Halimbawa Street'],
  // Payment OR number, method and statement names (ADR0029, contract 1.9.0), on its own fresh database
  // after web/e2e/seed-payment.ts (OR-UI-0001, cash, OR 0001234) and web/e2e/seed-payment-or.ts (OR-UI-0002,
  // GCash, no OR; OR-UI-LEGACY, inserted in SQL with neither, as before migration 019). LINTEL_ONLY='^or-'
  // selects the run. The read-only states come first; or-payment-submit writes one payment (OR-000125).
  ['or-bill-payments', 'landlord', '/bills/BILL-TEN-1205-04', ALL, 'Not recorded'],
  ['or-payment-dialog', 'landlord', '/bills/BILL-TEN-1205-04#pay-open', ALL, 'Choose how the tenant paid'],
  ['or-payment-typed', 'landlord', '/bills/BILL-TEN-1205-04#payor-typed', [1280, 375], 'Up to 20 letters'],
  ['or-payment-missing', 'landlord', '/bills/BILL-TEN-1205-04#payor-missing', [1280, 375], 'Choose how the tenant paid.'],
  ['or-payment-bad', 'landlord', '/bills/BILL-TEN-1205-04#payor-bad', [1280, 375], 'Use only letters, digits and hyphens'],
  ['or-payment-dup', 'landlord', '/bills/BILL-TEN-1205-04#payor-dup', [1280, 375], 'That OR number is already used for this property.'],
  ['or-payment-submit', 'landlord', '/bills/BILL-TEN-1205-04#payor-submit', [1280], 'Payment recorded'],
  ['or-bill-after', 'landlord', '/bills/BILL-TEN-1205-04', ALL, 'OR-000125'],
  ['or-receipt-80', 'landlord', '/bills/BILL-TEN-1205-04/receipts/OR-UI-0001', ALL, 'Acknowledgement receipt'],
  ['or-receipt-80-paper', 'landlord', '/bills/BILL-TEN-1205-04/receipts/OR-UI-0001#print-media', [1280], 'Acknowledgement receipt'],
  ['or-receipt-a4', 'landlord', '/bills/BILL-TEN-1205-04/receipts/OR-UI-0001?paper=a4', ALL, 'Acknowledgement receipt'],
  ['or-receipt-legacy', 'landlord', '/bills/BILL-TEN-1205-04/receipts/OR-UI-LEGACY', ALL, 'Not recorded'],
  ['or-receipt-tenant', 'tenant', '/bills/BILL-TEN-1205-04/receipts/OR-UI-0001', TENANT, 'Not available'],
  ['or-statements', 'tenant', '/statements', TENANT, 'BILL-TEN-1205-03'],
  ['or-statement-detail', 'tenant', '/statements/BILL-TEN-1205-03', TENANT, 'Synthetic Lintel Property'],
  ['or-print-statement-tenant', 'tenant', '/statements/BILL-TEN-1205-03/print', TENANT, 'Billed to'],
  ['or-print-statement-paper', 'tenant', '/statements/BILL-TEN-1205-03/print#print-media', [1280], 'Billed to'],
  ['or-print-statement-staff', 'landlord', '/bills/BILL-TEN-1205-04/print', ALL, 'Billed to'],
  // Tenant payments and the acknowledgement receipt (ADR0034, contract 1.14.0) on the demo seed
  // (app/demo/seed-demo.ts), LINTEL_ONLY='^tr-' with LINTEL_ACCOUNTS naming demo.admin, demo.landlord and
  // demo.tenant01 and LINTEL_UI_PASSWORD the documented demo-only password. LINTEL_TR_BILL and LINTEL_TR_REF
  // name one of demo.tenant01's payments, LINTEL_TR_OTHER_BILL a bill of another tenant (read from the
  // seeded database; the defaults are the demo seed's).
  ['tr-payments', 'tenant', '/payments', ALL, 'recorded on your bills'],
  ['tr-receipt-a4', 'tenant', `/payments/${TR_BILL}/receipts/${TR_REF}`, ALL, 'Acknowledgement receipt'],
  ['tr-receipt-a4-paper', 'tenant', `/payments/${TR_BILL}/receipts/${TR_REF}#print-media`, [1280], 'Acknowledgement receipt'],
  ['tr-receipt-80', 'tenant', `/payments/${TR_BILL}/receipts/${TR_REF}?paper=80mm`, ALL, 'Acknowledgement receipt'],
  ['tr-receipt-other', 'tenant', `/payments/${TR_OTHER_BILL}/receipts/${TR_REF}`, ALL, 'Receipt not found'],
  ['tr-receipt-staff', 'landlord', `/bills/${TR_BILL}/receipts/${TR_REF}`, ALL, 'Acknowledgement receipt'],
  ['tr-statements', 'tenant', '/statements', [375], 'Statements'],
];

// LINTEL_ONLY=<regex> limits the run to the matching shot names.
const only = process.env.LINTEL_ONLY ? new RegExp(process.env.LINTEL_ONLY) : null;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });
const log = [];
const contexts = {};

async function contextFor(role) {
  if (role === null) return browser.newContext({ reducedMotion: 'reduce' });
  if (contexts[role]) return contexts[role];
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${base}/sign-in`);
  await page.getByLabel('Email').fill(ACCOUNTS[role]);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(url => !url.pathname.startsWith('/sign-in'), { timeout: WAIT });
  await page.close();
  contexts[role] = ctx;
  return ctx;
}

for (const [name, role, path, widths, ready] of SHOTS) {
  if (only && !only.test(name)) continue;
  const ctx = await contextFor(role);
  for (const width of widths) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', e => errors.push(String(e)));
    await page.setViewportSize({ width, height: width === 375 ? 812 : 800 });
    const [clean, hash] = path.split('#');
    await page.goto(`${base}${clean}`);
    if (hash?.startsWith('pay-')) {
      // Payment dialog states on a disposable database: pay-open, pay-hint-<amount>
      // (typed, not sent) and pay-submit-<amount> (writes one synthetic payment).
      const [, mode, pesos] = hash.split(/-(open|hint|submit)-?/);
      await page.getByRole('button', { name: 'Record payment' }).first().waitFor({ timeout: WAIT });
      await page.getByRole('button', { name: 'Record payment' }).first().click();
      if (mode !== 'open') {
        // Contract 1.9.0 (ADR0029 D7): the method is required; these states pay in cash with no OR number.
        await page.getByRole('dialog').getByRole('combobox', { name: 'Payment method' }).click();
        await page.getByRole('option', { name: 'Cash', exact: true }).click();
        await page.getByLabel('Transaction reference').fill(`UI-${mode.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`);
        await page.getByLabel('Amount in pesos').fill(pesos);
        if (mode === 'submit') await page.getByRole('dialog').getByRole('button', { name: 'Record payment' }).click();
      }
    }
    if (hash?.startsWith('payor')) {
      // ADR0029 payment dialog states on BILL-TEN-1205-04 (web/e2e/seed-payment.ts recorded OR 0001234 there):
      // payor-typed (OR typed in small letters, shown in capitals, not sent), payor-missing (sent empty,
      // refused in the page), payor-bad (a spaced OR number, refused in the page), payor-dup (OR 0001234
      // again: 409 on officialReceiptNumber) and payor-submit (Bank transfer with OR-000125, written).
      const mode = hash.slice('payor-'.length);
      const dialog = page.getByRole('dialog');
      await page.getByRole('button', { name: 'Record payment' }).first().waitFor({ timeout: WAIT });
      await page.getByRole('button', { name: 'Record payment' }).first().click();
      if (mode !== 'missing') {
        await dialog.getByRole('combobox', { name: 'Payment method' }).click();
        await page.getByRole('option', { name: mode === 'submit' ? 'Bank transfer' : 'GCash', exact: true }).click();
        await dialog.getByLabel('Transaction reference').fill(`UI-OR-${Date.now().toString(36).toUpperCase()}`);
        await dialog.getByLabel('OR number').pressSequentially({ typed: 'or-000125', bad: 'OR 0001/25', dup: '0001234', submit: 'or-000125' }[mode]);
        await dialog.getByLabel('Amount in pesos').fill('500.00');
      }
      if (mode !== 'typed') await dialog.getByRole('button', { name: 'Record payment' }).click();
      if (mode === 'submit') await dialog.waitFor({ state: 'detached', timeout: WAIT });
    }
    if (hash?.startsWith('refund')) {
      // Refund payout dialog states: refund-open, refund-empty (sent without a
      // reference, nothing written) and refund-submit (writes one synthetic payout).
      const table = page.getByRole('table', { name: /Credit refunds of/ });
      await table.getByRole('button', { name: 'Record payout' }).first().waitFor({ timeout: WAIT });
      await table.getByRole('button', { name: 'Record payout' }).first().click();
      if (hash === 'refund-empty') await page.getByRole('dialog').getByRole('button', { name: 'Record payout' }).click();
      if (hash === 'refund-submit') {
        await page.getByLabel('Transaction reference').fill(`UI-PAYOUT-${Date.now().toString(36).toUpperCase()}`);
        await page.getByRole('dialog').getByRole('button', { name: 'Record payout' }).click();
      }
    }
    if (hash?.startsWith('charge')) {
      // Damage charge dialog states: charge-open, charge-empty (sent with nothing chosen, nothing
      // written), charge-submit (writes the charge) and charge-stale (a second page records the
      // charge while this dialog is open, then this one is sent and answered 409).
      const fill = async p => {
        await p.getByRole('button', { name: 'Record damage charge' }).first().waitFor({ timeout: WAIT });
        await p.getByRole('button', { name: 'Record damage charge' }).first().click();
        if (hash === 'charge-open' || hash === 'charge-empty') return;
        await p.getByRole('dialog').getByRole('checkbox').first().check();
        await p.getByLabel('Amount in pesos').fill('2,750.00');
        await p.getByLabel('Evidence references').fill('EV-5b0e8c8a-1d2f-4c3b-9a7e-2f6d1c0b9e41');
      };
      await fill(page);
      if (hash === 'charge-empty') await page.getByRole('dialog').getByRole('button', { name: /^(Record damage charge|Post ₱.* to final bill)$/ }).click();
      if (hash === 'charge-stale') {
        const other = await ctx.newPage();
        await other.setViewportSize({ width: 1280, height: 800 });
        await other.goto(`${base}${clean}`);
        await fill(other);
        await other.getByRole('dialog').getByRole('button', { name: /^(Record damage charge|Post ₱.* to final bill)$/ }).click();
        await other.getByText('Damage charge recorded').first().waitFor({ timeout: WAIT });
        await other.close();
      }
      if (hash === 'charge-submit' || hash === 'charge-stale') await page.getByRole('dialog').getByRole('button', { name: /^(Record damage charge|Post ₱.* to final bill)$/ }).click();
      if (hash === 'charge-submit') await page.getByRole('dialog').waitFor({ state: 'detached', timeout: WAIT });
    }
    if (hash?.startsWith('cond') || hash?.startsWith('perform')) {
      // Checklist states: cond-open, cond-empty (sent with no condition, nothing written), cond-submit
      // (records the asset through POST /v1/condition-records), perform-open, perform-submit (performs
      // through POST /v1/inspections/{code}/complete) and perform-stale (the asset is recorded, a second
      // page performs while this dialog is open, then this one is sent and answered 422).
      const record = async p => {
        await p.getByRole('button', { name: 'Record condition' }).first().click();
        await p.getByLabel('Condition', { exact: true }).fill('damaged');
        await p.getByLabel('Notes', { exact: true }).fill('Synthetic cabinet door split at the hinge');
        await p.getByRole('dialog').getByRole('button', { name: 'Record condition' }).click();
        await p.getByRole('dialog').waitFor({ state: 'detached', timeout: WAIT });
      };
      const panel = page.getByRole('region', { name: 'Checklist' });
      await panel.waitFor({ timeout: WAIT });
      await panel.getByRole('button').first().waitFor({ timeout: WAIT });
      if (hash.startsWith('cond')) {
        if (hash === 'cond-submit') await record(page);
        else {
          await page.getByRole('button', { name: 'Record condition' }).first().click();
          if (hash === 'cond-empty') await page.getByRole('dialog').getByRole('button', { name: 'Record condition' }).click();
        }
      } else {
        if (await page.getByRole('button', { name: 'Record condition' }).count()) await record(page);
        await page.getByRole('button', { name: 'Mark inspection performed' }).click();
        if (hash === 'perform-stale') {
          const other = await ctx.newPage();
          await other.setViewportSize({ width: 1280, height: 800 });
          await other.goto(`${base}${clean}`);
          await other.getByRole('button', { name: 'Mark inspection performed' }).click();
          await other.getByRole('dialog').getByRole('button', { name: 'Mark performed' }).click();
          await other.getByText('Inspection performed').first().waitFor({ timeout: WAIT });
          await other.close();
        }
        if (hash === 'perform-submit' || hash === 'perform-stale') await page.getByRole('dialog').getByRole('button', { name: 'Mark performed' }).click();
        if (hash === 'perform-submit') await page.getByRole('dialog').waitFor({ state: 'detached', timeout: WAIT });
      }
    }
    if (hash?.startsWith('dep')) {
      // Deposit entry states: dep-open, dep-hint-<kind>[-<amount>] (filled and sent only where the page
      // refuses before sending) and dep-submit-<kind>[-<amount>] (sent; the server answers).
      const [, mode, kind, pesos] = /^dep-(open|hint|submit)(?:-([a-z_]+))?(?:-(.+))?$/.exec(hash) ?? [];
      await page.getByRole('button', { name: 'Post deposit entry' }).waitFor({ timeout: WAIT });
      await page.getByRole('button', { name: 'Post deposit entry' }).click();
      const dialog = page.getByRole('dialog');
      if (mode !== 'open') {
        await dialog.getByRole('combobox', { name: 'Entry' }).click();
        await page.getByRole('option', { name: { deposit_hold: 'Deposit received', deposit_apply: 'Applied to the final bill', refund: 'Refunded to the tenant', settlement: 'Deposit settled' }[kind] }).click();
        if (kind === 'deposit_apply' && mode === 'submit') {
          await dialog.getByRole('combobox', { name: 'Final bill' }).click();
          await page.getByRole('option').first().click();
        }
        if (pesos) await dialog.getByLabel('Amount in pesos').fill(pesos);
        if (pesos || kind === 'settlement') await dialog.getByRole('button', { name: 'Post entry' }).click();
        if (mode === 'submit' && kind !== 'deposit_apply') await dialog.waitFor({ state: 'detached', timeout: WAIT });
      }
    }
    if (hash?.startsWith('adj')) {
      // Adjustment states: adj-open, adj-empty (sent with nothing entered, nothing written), adj-submit (writes one line).
      await page.getByRole('button', { name: 'Post adjustment' }).waitFor({ timeout: WAIT });
      await page.getByRole('button', { name: 'Post adjustment' }).click();
      const dialog = page.getByRole('dialog');
      if (hash === 'adj-submit') {
        await dialog.getByRole('combobox', { name: 'Adjustment' }).click();
        await page.getByRole('option', { name: 'Take off the bill' }).click();
        await dialog.getByLabel('Amount in pesos').fill('150.00');
        await dialog.getByLabel('Reason').fill('Synthetic meter reread, water share corrected');
      }
      if (hash !== 'adj-open') await dialog.getByRole('button', { name: 'Post adjustment' }).click();
      if (hash === 'adj-submit') await dialog.waitFor({ state: 'detached', timeout: WAIT });
    }
    if (hash?.startsWith('pw')) {
      // Password change states: pw-mismatch (refused in the page), pw-common (400 INVALID_INPUT from the
      // SecLists check), pw-wrong (401 INVALID_CREDENTIALS, one counted failure) and pw-submit (changes it).
      const form = page.getByRole('region', { name: 'Change password' });
      await form.waitFor({ timeout: WAIT });
      const fresh = `Ui-next-${Date.now().toString(36)}-pass`;
      await form.getByLabel('Current password').fill(hash === 'pw-wrong' ? 'not-the-current-one' : password);
      const next = hash === 'pw-common' ? 'unbelievable' : fresh;
      await form.getByLabel('New password', { exact: true }).fill(next);
      await form.getByLabel('New password again').fill(hash === 'pw-mismatch' ? `${next}x` : next);
      await form.getByRole('button', { name: 'Change password' }).click();
    }
    if (hash?.startsWith('mx-')) {
      // Task corrections (ADR0031 D15); see the mx- shots above for the modes.
      const [, kind, mode, code] = /^mx-(edit|cancel|reopen|complete)-([a-z]+)-(.+)$/.exec(hash) ?? [];
      const dialog = page.getByRole('dialog');
      const label = { edit: `Edit due date of ${code}`, cancel: `Cancel ${code}`, reopen: `Reopen ${code}`, complete: `Complete ${code}` };
      const send = { edit: 'Save due date', cancel: 'Cancel task', reopen: 'Reopen task', complete: 'Complete task' };
      const reason = { cancel: 'Aircon replaced', reopen: 'Marked done by mistake' };
      const click = async (p, name) => {
        await p.getByRole('button', { name, exact: true }).first().waitFor({ timeout: WAIT });
        await p.getByRole('button', { name, exact: true }).first().click();
      };
      if (mode === 'stale') {
        const by = kind === 'complete' ? 'cancel' : kind;
        const p = await ctx.newPage();
        await p.setViewportSize({ width: 1280, height: 800 });
        await p.goto(`${base}${clean}`);
        await click(p, label[by]);
        await p.getByRole('dialog').getByLabel('Reason').fill(by === 'cancel' ? 'Visit called off' : 'Visit is back on');
        await p.getByRole('dialog').getByRole('button', { name: send[by], exact: true }).click();
        await p.getByRole('dialog').waitFor({ state: 'detached', timeout: WAIT });
        await p.close();
      }
      await click(page, label[kind]);
      if (kind === 'edit' && mode !== 'open') await dialog.getByLabel('New due date').fill(mode === 'dup' ? '2026-10-29' : '2026-10-31');
      if (reason[kind] && !['open', 'blank'].includes(mode)) await dialog.getByLabel('Reason').fill(reason[kind]);
      if (mode !== 'open') await dialog.getByRole('button', { name: send[kind], exact: true }).click();
      if (mode === 'submit') await dialog.waitFor({ state: 'detached', timeout: WAIT });
    }
    if (hash?.startsWith('mt-') || hash?.startsWith('ms-')) {
      // Maintenance states. mt-<open|submit|stale>-<taskCode>: the Complete dialog, sent, or sent after a
      // second page completed the task. ms-gen-<open|submit|stale>-<scheduleCode>: Generate task (stale: a
      // second page deactivates the schedule first; dup: a second page generates it first). ms-edit-<open|change>-<scheduleCode>: Edit, untouched
      // or with the interval changed (not sent). ms-new-<open|empty|dup|submit>: New schedule, open, sent
      // empty (refused in the page), sent with the taken code SCHED-EXTRA-01, or sent as SCHED-UI-NEW.
      const [, area, mode, code] = /^(mt|ms)-((?:gen|edit|new)-[a-z]+|open|submit|stale)(?:-(.+))?$/.exec(hash) ?? [];
      const dialog = page.getByRole('dialog');
      const click = async (p, name) => {
        await p.getByRole('button', { name, exact: true }).first().waitFor({ timeout: WAIT });
        await p.getByRole('button', { name, exact: true }).first().click();
      };
      const other = async run => {
        const p = await ctx.newPage();
        await p.setViewportSize({ width: 1280, height: 800 });
        await p.goto(`${base}${clean}`);
        await run(p);
        await p.close();
      };
      if (area === 'mt') {
        if (mode === 'stale') {
          await other(async p => {
            await click(p, `Complete ${code}`);
            await p.getByRole('dialog').getByRole('button', { name: 'Complete task' }).click();
            await p.getByText('Task completed').first().waitFor({ timeout: WAIT });
          });
        }
        await click(page, `Complete ${code}`);
        if (mode !== 'open') await dialog.getByRole('button', { name: 'Complete task' }).click();
        if (mode === 'submit') await dialog.waitFor({ state: 'detached', timeout: WAIT });
      } else if (mode.startsWith('gen-')) {
        await click(page, `Generate task from ${code}`);
        if (mode === 'gen-dup') {
          await other(async p => {
            await click(p, `Generate task from ${code}`);
            await p.getByRole('dialog').getByRole('button', { name: 'Generate task' }).click();
            await p.getByText('Task generated').first().waitFor({ timeout: WAIT });
          });
        }
        if (mode === 'gen-stale') {
          await other(async p => {
            await click(p, `Edit ${code}`);
            await p.getByRole('dialog').getByRole('checkbox', { name: 'Active' }).click();
            await p.getByRole('dialog').getByRole('button', { name: 'Save changes' }).click();
            await p.getByText('Schedule saved').first().waitFor({ timeout: WAIT });
          });
        }
        if (mode !== 'gen-open') await dialog.getByRole('button', { name: 'Generate task' }).click();
        if (mode === 'gen-submit') await page.getByText(/Task generated|already exists/).first().waitFor({ timeout: WAIT });
      } else if (mode.startsWith('edit-')) {
        await click(page, `Edit ${code}`);
        if (mode === 'edit-change') await dialog.getByLabel('Interval in days').fill('45');
      } else {
        await click(page, 'New schedule');
        if (mode === 'new-dup' || mode === 'new-submit') {
          await dialog.getByRole('combobox', { name: 'Asset' }).click();
          await page.getByRole('option', { name: /ASSET-U-2101-BR1-B2/ }).click();
          await dialog.getByLabel('Schedule code').fill(mode === 'new-dup' ? 'SCHED-EXTRA-01' : 'SCHED-UI-NEW');
          await dialog.getByLabel('Interval in days').fill('180');
          await dialog.getByLabel('First due date').fill('2026-12-01');
        }
        if (mode !== 'new-open') await dialog.getByRole('button', { name: 'Create schedule' }).click();
        if (mode === 'new-submit') await dialog.waitFor({ state: 'detached', timeout: WAIT });
      }
    }
    if (hash === 'print-media') await page.emulateMedia({ media: 'print' });
    if (hash === 'bad') {
      await page.getByLabel('Email').fill(ACCOUNTS.landlord);
      await page.getByLabel('Password').fill('not-the-password-for-this');
      await page.getByRole('button', { name: 'Sign in' }).click();
    }
    try {
      await page.getByText(ready, { exact: false }).first().waitFor({ timeout: WAIT });
    } catch (error) {
      // Keep what the page showed when the ready text never came, for the critique notes.
      await page.screenshot({ path: join(out, `${name}-${width}-not-ready.png`) });
      throw error;
    }
    // A panel still loading its list is not the state under review: wait for every Loading status to go.
    await page.waitForFunction(() => ![...document.querySelectorAll('[role="status"]')].some(e => /^Loading/.test(e.textContent ?? '')), null, { timeout: WAIT });
    await page.evaluate(() => document.fonts.ready);
    const file = join(out, `${name}-${width}.png`);
    // A dialog overlay is fixed to the viewport, so dialog states are captured at viewport size.
    await page.screenshot({
      path: file,
      fullPage:
        !(hash?.startsWith('pay') || hash?.startsWith('refund') || hash?.startsWith('charge') || hash?.startsWith('cond') || hash?.startsWith('perform') || hash?.startsWith('dep') || hash?.startsWith('adj') || /^(mt|ms|mx)-/.test(hash ?? '')) ||
        hash.startsWith('pay-submit') || hash === 'payor-submit' || hash === 'refund-submit' || hash === 'charge-submit' || hash === 'cond-submit' || hash === 'perform-submit' ||
        (hash.startsWith('dep-submit') && !hash.includes('deposit_apply')) || hash === 'adj-submit' ||
        (/^(mt|ms)-/.test(hash) ? /^(mt-submit|ms-new-submit)/.test(hash) || /Task generated/.test(ready) : false),
    });
    // Overflow probe: no horizontal page scroll, no clipped nav or buttons.
    const probe = await page.evaluate(() => {
      const docW = document.documentElement.scrollWidth;
      const clipped = [...document.querySelectorAll('button, nav a, header a')]
        .filter(el => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().height > 48)
        .map(el => el.textContent?.trim());
      return { horizontalOverflow: docW > window.innerWidth, clipped };
    });
    // Print views: also save the PDF Chromium prints, with the page size the print CSS asks for.
    if ((path.includes('/print') || path.includes('/receipts/')) && width === widths[0] && !/Not available|not found/.test(ready)) {
      await page.pdf({ path: join(out, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
    }
    log.push({ name, role, width, file, errors, ...probe });
    await page.close();
  }
}
await browser.close();
writeFileSync(join(out, 'screens.json'), JSON.stringify(log, null, 2) + '\n');
console.log(JSON.stringify(log.map(l => ({ s: `${l.name}-${l.width}`, e: l.errors.length, o: l.horizontalOverflow, c: l.clipped })), null, 0));
