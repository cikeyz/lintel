# Lintel HTTP Wire Rules

Version: 1.0.0. Date: 2026-10-13. Status: initial authored contract for independent review, not frozen or implemented. Sources: PRD/use cases, live schema rulings/ADRs and C03 surviving interface rules.

## Authority, identifiers and money

openapi.yaml is the reviewed wire authority; zod/index.ts is its runtime shape mirror. routes.json is an authored inventory, not existing Hono code. The checker compares schema/method/path/header/role/requirement sets without modifying YAML. generate-contract.ts is an intentional initial-authoring tool; after freeze, regeneration is part of a dedicated versioned contract PR, never an automatic feature-side rewrite.

Retain the 50 source method/path pairs. Numeric domain PKs stay private; public codes resolve to real FKs through scoped SQL. Legacy parameter names such as id, tenantId, billId and billingCycleId carry the public code of the identified resource, not its BIGINT row key. Identity-user IDs are public UUIDs. New rate/rule/condition/schedule/task labels follow SR-31. Labels, including opaque evidence refs, never grant permission.

Money is integer centavos, currency PHP only. Single stored amounts fit NUMERIC(12,2), maximum 999999999999 centavos. Read-only SUM aggregates are safe signed integers and are not clamped to hide credits/reversals. Monthly rent/deposit/cost may be zero; utility/charge/payment amounts are positive, adjustment amounts are signed nonzero. Shape checks do not replace exact allocation math, deposit conservation or real PG constraints.

## Request and response behavior

Unsafe requests require exact Origin. Authenticated unsafe requests require X-CSRF-Token; login/token reset requires Origin without an existing CSRF session. Production uses __Host-rt_session; local development uses rt_session_dev. Cookie/CSRF/session hashes and credentials never enter the public user DTO or audit body.

Successful domain mutations require Idempotency-Key scoped by authenticated actor and canonical method/path. Same key/body returns original minimal result as HTTP200 with no new domain writes; different body is422 KEY_REUSE with rule. Auth/session/password payloads use their source auth lifecycle and are excluded from the domain-key store. Persist hashes and minimal non-PII result in audit transaction, with a partial unique index for races. Authenticate and re-check current scope before replay. An already-posted billing cycle is a zero-write existing-result path, not a second audit or bill run.

List endpoints use offset page default1 and limit default20, maximum100, stable creation/key ordering, Link and X-Total-Count after SQL scope/filter. Occupancy requires unitCode or roomCode; supplied refs must agree. Patch bodies with no meaningful change fail validation in the service; they do not create an empty audited mutation.

GET /v1/dashboard/summary requires propertyCode because the returned dashboard represents one property. The server applies the caller's current grant scope to that code; it never silently chooses a property for a multi-property account. OpenAPI query requiredness mirrors the Zod query schema.

Every failure is RFC9457 application/problem+json with type/title/status/detail/instance/code/retryable, details for field errors and a required rule on422. Wrong capability is403; out-of-scope existing object is404 with no fields before any restriction/capacity response. Invalid session is uniformly401 SESSION_INVALID; login credential failure is401 INVALID_CREDENTIALS.409 uses the current domain guard,429 includes Retry-After,500/503 reveal no SQL. Replay success never returns201.

Every /v1 response is no-store with browser-hardening headers. HSTS is production TLS only. All JSON request bodies, including optional photo base64, are capped at262144 bytes before parse; no arbitrary URL/path is an evidence input. The upload contract accepts JPEG/PNG/WebP and the future implementation must validate decoded media and scope before retaining it. Reads return a scoped evidence object, not a public file URL. Staging/cleanup of private blobs is separate from atomic SQL-domain effects; no upload is claimed executed here.

## Authorization and domain bindings

Admin alone creates the property registry and manages users/grants/audit; landlord works on granted property records. Tenant may read own statements/person context and file/read own reports. Report context supplies only permitted asset/category codes needed for that form. Lookup category names are not private care history. Tenant cannot send verification, classification, actor identity, repair costs, restriction or clearance fields.

Tenant registration is scoped by registrationPropertyCode before its first tenancy. Later linked stays may supply scope; self identity remains app_user.tenant_id. Space/rate/charge/report/baseline/evidence IDs must share the actual permitted ancestry. Unit capacity/availability, bill balance/status, task overdue and baseline_pending are derived.

Assignment creates pending move-in inspection. Transfer's old-close and new-open use the same transaction and the appropriate inspection/final-header effects; a failed target leaves the old stay open. Close creates the unique move-out inspection and final header without editing the regular bill. Financial damage requires a performed move-out inspection, authorized tenant-caused report/baseline/evidence, one charge and one damage line. Individual utility target is persisted via tenancy FK; damage is not a utility type. A share is billed once and final bills never copy regular money.

CompleteInspection accepts an empty conditionCodes array when zero registered assets apply at the request time. The scoped service still checks exact checklist completeness, unique condition codes and matching asset/tenancy/inspection provenance before recording performance; an empty body does not bypass that guard. Photos remain optional.

RestrictionTarget accepts room or bed only, matching their persisted restriction triples. Unit-wide blocks use the applicable room/bed operations; the unit has no independent restriction field. Clearance applies to the named target with its own repair/resolution guard and does not implicitly clear other targets.

Deposit kind determines direction; apply credits its linked final bill once, refund leaves the held pool, settlement is zero. Validate conservation and remaining due under tenancy/bill locks. Add corrections as audited nonzero adjustments, not edits to posted history. After report repair or authorized recorded resolution, canonical explicit clearance lifts restriction; no generic PATCH or special admin bypass exists.

## Deliberate deferrals and review

CSV/audit export, public marketplace, external payment gateway, service/webhook/stub/reconcile endpoints and a fourth role are outside this contract. Print is a scoped frontend statement view, not an unauthenticated export. No live notification to a real recipient occurs in contract/tool tests.

Initial version1.0.0 follows C03. Dedicated contract review needs the path owner plus the second/module reviewers before G2 freeze. No instructor answer, approval, deployed endpoint, PostgreSQL run or role/concurrency behavior is proved by shape/drift tests.
