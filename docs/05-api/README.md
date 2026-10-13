# 05-api - Lintel API Reference

Version:1.0.0. Status: authored human reference; independent contract review and implementation pending.

The wire authority is [OpenAPI](../../contracts/openapi.yaml) and its matching [Zod](../../contracts/zod/index.ts). See [endpoint inventory](../../contracts/endpoint-inventory.md), [wire rules](../../contracts/wire-rules.md), and [field mapping](field-mapping.md). The YAML and runtime shapes change together only through a dedicated versioned contract PR with the required second reviewer.

Current endpoints are an authored interface, not a running API. No schema/route/header check substitutes for scope, rollback, concurrency or role enforcement against real PG16. The public values remain labels, integer centavos and PHP; private BIGINT joins and filesystem paths are not DTO fields.
