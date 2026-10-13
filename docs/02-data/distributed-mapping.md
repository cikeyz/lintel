# Course Module 7 Mapping for the Fused Design

Date: 2026-10-13. Status: authored course note; no distributed-system implementation claim. Source: course-im/MDs/07_Module-7_Introduction-Distributed-Databases.md and ADR0010.

Ledger and Upkeep are modules in one application and one PostgreSQL schema. Their keys and transaction boundaries are local to that schema. This is not the earlier two-database REST design, and the project does not demonstrate cross-system HMAC, ordering/reconcile, distributed commit or a sharded/replicated database algorithm.

A browser/API may run separately from the PostgreSQL host and Neon may be remote, but placement alone does not prove a course distributed-database mechanism. The relevant comparison is why this prototype chooses one ACID transaction and real FKs instead of the earlier transport/consistency boundary. The defense uses implemented SQL transactions and constraints as evidence, and the course note distinguishes those from concepts in Module7.
