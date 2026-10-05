---
name: dbms-knowledge
description: Use when answering CMPE 401 DBMS content questions, sourcing answers, or verifying DBMS claims. Course identity, IM-first source priority, lesson overviews, and answer rules. The IM is canonical; this skill is the map, not the content.
---

# DBMS Knowledge (CMPE 401)

> Note: if this skill did not auto-load (some harnesses skip nested skills), read it and the sibling `dbms-activity` skill manually before working in DBMS; `DBMS/AGENTS.md` carries the same context.

Course knowledge for **Database Management Systems** (CMPE 401), BSCpE 4-6, PUP Manila. Instructor: **Engr. Florinda Hortal Oquindo** (her BOHS pattern earned a flat 1.0; this course follows the same discipline).

## Source priority (IM-first)

1. **IM / lesson slides** (canonical): `Course-Materials/IM/MDs/` for chapter chunks and `Course-Materials/PPT-Slides/Lesson-0N.md` for the professor's decks. Always prefer exact IM phrasing.
2. **Instructor guidance**: announcements, async session material, class-secretary notes.
3. **Standard DB textbooks**: Connolly & Begg, Elmasri & Navathe.
4. **SQL standards and academic papers**: SQL standard docs (ISO/IEC 9075), textbooks, papers via paper search.
5. **Web**: secondary/supplementary only, never the primary basis for an answer.

### Coding and SQL activities

- IM/lesson first; for code, the engine's official docs (sqlite3, PostgreSQL, MySQL, per the lesson) and ISO/IEC 9075 are the next tier.
- Code answers must execute correctly on a real engine, not merely read correctly. See the `dbms-activity` skill for the coding lifecycle.

Until the IM lands, everything below is `PRELIMINARY`. Re-verify against the lesson material the moment it exists.

## Lesson overviews

### Lesson 1: Understanding Data and Databases (PRELIMINARY)

Core concepts, the essentials only:

- **Data vs information**: data is raw, unprocessed facts/values (e.g., the number "2026"); information is data given context, meaning, and purpose (e.g., "enrolled in 2026"). In the database context, the data in tables becomes information only through processing, querying, and interpretation. The activity asks: define both, then differentiate them in the context of databases.
- **Data to information processing**: the pipeline is collection/input -> storage -> processing/transformation (sorting, aggregating, filtering, computing) -> output/presentation -> interpretation/use. Feedback can refine the cycle. Databases sit at the storage and processing stages.
- **What is SQL**: SQL (Structured Query Language) is the standard language for defining, querying, updating, and managing relational databases. Subdivided into DDL (schema), DML (data), DCL (permissions), TCL (transactions). Standardized by ISO/IEC 9075, implemented (with dialects) by MySQL, PostgreSQL, SQL Server, Oracle, etc.
- **Why good database design matters**: design determines data integrity (no duplication/anomalies through normalization), query performance, scalability, maintainability, and security. Bad design causes redundancy, update/insert/delete anomalies, inconsistent data, and expensive fixes later. Design decisions made up front are the cheapest errors to avoid.

Course context: 2.0 units, lab-heavy (6.0 lab hours), Thu 07:30-09:00 + Sat 04:30-06:00 and 06:00-09:00. Monday classes are NOT part of DBMS.

## Answer rules (subjective-first course)

- DBMS activities so far are essay-type with a citation requirement: define, differentiate, explain, argue. Write formal academic English, structured paragraphs, in-text citations, and a reference list (APA style unless the professor says otherwise).
- Claims must trace to the lesson/IM first, then textbooks, then web. If a claim can only be supported by a secondary source, say so.
- Flag any item below 90% confidence to Carl before finalizing.
- Verbatim IM citations (exact text in italics with location) are the gold standard for objective items; DBMS may introduce them later.

## Cross-reference

For the activity lifecycle and the multi-POV review loop, see the `dbms-activity` skill.