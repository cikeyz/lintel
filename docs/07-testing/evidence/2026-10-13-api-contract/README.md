# API Contract Authoring Evidence - 2026-10-13

Base: dedicated schema branch a1a5d42, stacked on PM draft PR3 and schema draft PR4. This is shape/drift tooling, not an application or PostgreSQL run.

Executed under Node22.21.1:

- npm exec --yes --package=node@22.21.1 -- node --import tsx scripts/check-contract.ts:144 schemas compile,106 authored pairs,50 source pairs preserved,5 charges/23 allocations/5 stored statement lines, zero drift/ref/header/role/golden errors.
- npm exec --yes --package=node@22.21.1 -- node node_modules/vitest/vitest.mjs run:11 tests pass, including fractional/overflow money, retired roles, reporter-supplied verification fields, wrong space grain, persisted individual target, unsafe evidence refs,422 rule presence and edited YAML/route/header drift.
- npm run typecheck -- --extendedDiagnostics:strict TypeScript5.9.3 emits no diagnostics; file/line/check statistics captured. The compiler runs in the current Node24.19.0 executor; contract check/test compatibility is separately executed with Node22.

Earlier Node24.19.0 check and11 tests also pass. JSON Schema validation uses AJV2020 plus formats, independently of the Zod fixture parse. Golden arithmetic/conservation is checked from the committed synthetic JSON, not claimed from a database seed.

Pinned dependencies and package-lock.json support npm ci --prefix contracts --ignore-scripts. YAML generation is intentional initial authoring, and the checker never rewrites it. Security/error responses use reusable components to keep the YAML reviewable.

Application/Hono route coverage, cookie enforcement, SQL scope/races/rollback and clean PG16 migrate/seed/verify remain G2-G4 implementation evidence. No instructor answer, sign-off, deployed app, real notification or actual photo upload is claimed.

