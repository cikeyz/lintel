# DBMS Course Assets

Source inventory for CMPE 401 - Database Management Systems.

## Status: IM ON FILE

The IM landed 2026-09-13: `CMPE-453_Database_Systems_Implementation_IM_Final0910` (markdown + PDF, 8 modules). Chapter chunks live in `MDs/`. Course content in the `dbms-knowledge` skill stays `PRELIMINARY` until answers are re-verified against the IM.

## Layout

```
CMPE-453_Database_Systems_Implementation_IM_Final0910.md    <- full IM markdown, source of record
CMPE-453_Database_Systems_Implementation_IM_Final0910.pdf   <- original PDF
MDs/                                                        <- verbatim chapter chunks (CPM convention)
  00_Front-Matter-and-Course-Contents.md
  01..08_Module-N_*.md                                      <- Modules 1-8
  09_Appendix-and-Certification-Forms.md                    <- OBTLP + certification forms
```

Chunking verified by byte-identical recombination against the full markdown (sha256 dba2d1f3).

Priority order for content sourcing is defined in the `dbms-knowledge` skill (IM canonical, then textbooks, then web).
