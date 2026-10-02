# Database

Placeholder for the single PostgreSQL 16 database of the fused application.
Planned contents: ordered migration files (`001` onward, immutable once applied,
each carrying its reverse statement in the header), the Drizzle schema mirror,
deterministic seeds with row-count assertions, and verification SQL. One schema
serves both the rental and billing module and the property care module, joined
by real foreign keys. Nothing here is authored yet; the schema and its
constraints are designed and frozen in Phase 1.
