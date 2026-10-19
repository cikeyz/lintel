# Payment OR number, method and statement names (ADR0029) - evidence

Date: 2026-10-19. Decided by Hark under delegation from CK (ADR0029). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container). Each part lands in
its own PR; CI on each PR head is the record of the CI run.

## Contract 1.9.0

CreatePayment gains the required paymentMethod (cash, gcash, maya,
bank_transfer, check, other) and the optional officialReceiptNumber (pattern
`^[0-9A-Z][0-9A-Z-]{0,19}$`, nullable); Payment gains both as nullable fields,
always present; Statement gains propertyName and tenantName (nonempty,
always present). wire-rules.md gains "Rulings applied in 1.9.0" (D4 to D6,
D10 to D14); the version moves to 1.9.0 in the YAML, routes.json, the
inventory, the package files and the documents that name it.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | The regressions of this change against the 1.8.0 YAML and Zod: 5 failed, 32 passed of 37. New: TC-NFR-API-001-CONTRACT-12 (version 1.9.0 and its rulings), TC-FR-003-CONTRACT-02 (method and OR number), TC-FR-005-CONTRACT-01 (statement names). TC-FR-003-CONTRACT-01 and TC-FR-007-CONTRACT-01 already existed and now also expect the 1.9.0 Payment and Statement fields. |
| [contract-green.txt](contract-green.txt) | 37 of 37 contract regressions pass on 1.9.0. |
| [contract-check.txt](contract-check.txt) | The contract checker: no schema, route or golden drift (150 schemas). |

The contract typecheck passes, web contract:check reports the regenerated
types in sync, and app tests/http-core.test.ts (contract version 1.9.0)
passes.

## Migration 019 (db/)

db/migrations/019_payment_receipt.sql adds payment.official_receipt_number and
payment.payment_method (both nullable, no backfill; D8, D10) with the CHECKs
ck_payment_official_receipt_number and ck_payment_method, the index
ix_payment_official_receipt_number, and the BEFORE INSERT trigger
guard_payment_receipt: a transaction advisory lock on (property, number), then
SQLSTATE 23505 named uq_payment_official_receipt_property when the number is
already recorded at the bill's property (D5). The fixture seeds 001 to 004 are
unchanged. The native behavior suite ran through a local shim that maps the
db/pg.py docker calls onto a native PG16 cluster (no Docker in the sandbox);
CI runs the same suite in its container.

| File | What it shows |
|---|---|
| [db-red-before.txt](db-red-before.txt) | TC-FR-003-PG16-06/07/08 without migration 019: 3 of 3 fail (no columns, no per-property refusal, the second concurrent writer does not wait on the advisory lock). |
| [db-behavior-tests.txt](db-behavior-tests.txt) | The full native suite with 019: 47 run, 46 pass, 1 live-URL case skipped, including TC-FR-003-PG16-06..08. |
| [db-drizzle-check.txt](db-drizzle-check.txt) | The Drizzle mirror checker on a clean 001 to 019 apply: no mismatches (65 checks, 38 explicit indexes). |

Clean apply of 001 to 019 with the four fixtures: verify core 14 and care 26
assertions, no mismatches.

## App and web kept on the contract

So that the app and web contract checks stay green on this PR, the app
already stores and returns the new payment fields and the statement names,
and existing tests and web stubs send or carry them (paymentMethod on every
POST /v1/payments, names on Statement fixtures). The ADR0029 route rules
(duplicate OR 409, audit fields, the demo seed ORs) and their tests are the
next PR.

| File | What it shows |
|---|---|
| [app-suite.txt](app-suite.txt) | App typecheck and the whole suite on a 001 to 019 template: 37 files, 232 tests pass. |
| [web-tests.txt](web-tests.txt) | Web contract types in sync, typecheck, 21 files and 148 tests pass, production build. |
| [a11y.txt](a11y.txt) | The axe scan over the seeded app: 71 scans and 7 keyboard checks, 0 failing. |

## Route rules (app/)

ADR0029 D5, D6 and D12 on `POST /v1/payments` in app/rent/payment-write-routes.ts:
after the taken-transactionReference check, an OR number already recorded on a
payment of the bill's property (through bill, tenancy and space) is 409
`DUPLICATE_RESOURCE` naming officialReceiptNumber; the migration 019 trigger's
23505 `uq_payment_official_receipt_property` maps to the same 409; the
PAYMENT_CREATE after row records officialReceiptNumber and paymentMethod. The
demo seed records an OR number per property series and a method matching each
reference channel. Tests in app/tests/payment-receipt.test.ts
(TC-FR-003-APP-33..37, TC-FR-005-APP-05, unique fixture prefix OR).

| File | What it shows |
|---|---|
| [app-red-before.txt](app-red-before.txt) | The six cases against the contract PR's route (fields stored, no OR rules yet): 3 of 6 fail (TC-FR-003-APP-33 no audit fields, APP-35 and APP-37 an unmapped 23505 answered 500). APP-34, APP-36 and FR-005-APP-05 already hold on the contract PR (body guard, replay digest, statement names). This run predates the held-transaction part of APP-37. |
| [app-green.txt](app-green.txt) | 6 of 6 pass with the route rules. |
| [app-mutation-controls.txt](app-mutation-controls.txt) | Eight source mutations, each applied alone: 7 killed, 1 survives (M2, dropping the OR pre-check, an equivalent mutant: the trigger and its mapping give the same 409 and write nothing). |
| [app-routes-suite.txt](app-routes-suite.txt) | App typecheck and the whole suite on a 001 to 019 template: 38 files, 238 tests pass. |
| [demo-seed.txt](demo-seed.txt) | `npm run seed:demo` on a fresh 001 to 019 database: 35 payments, each with an OR number (000101 upward per property) and a method. |
