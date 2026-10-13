# Lintel Damage Integration Flow (draft name until G1 freeze)

Version:0.2. Date:2026-10-13. Status: internal flow authored; review/rename and execution pending. Target name after actual G1 freeze: damage-integration-flow.md. October10 presentation is postponed.

1. Authorized assignment creates tenancy/history and unique pending move-in inspection atomically.
2. Staff captures condition per applicable asset for that tenancy, with optional private evidence refs; performed inspection is the baseline.
3. Ongoing reports/repairs preserve history without posting mid-tenancy financial damage.
4. Actual authorized close creates the unique move-out inspection and final bill header in one transaction.
5. Staff records final condition, compares with the same tenancy/asset baseline, and identifies occupants in the period.
6. Missing baseline stays undetermined. Existing damage requires a matching baseline FK; normal wear and existing damage are nonchargeable.
7. Landlord/admin verifies tenant-caused difference with identity/time/evidence and authorized positive amount.
8. One performed inspection/tenancy creates one verified_charge and one damage:<inspectionId> line on the final bill atomically. The regular bill and its posted amounts stay intact.
9. Hold4000 splits apply1500/refund2500 in the golden care beat; apply is a final-bill credit, not a second payment.
10. An authorized verified unfit issue restricts room/bed with reason/time/history/audit, blocking assignment.
11. After completed repair or authorized resolution, explicit clearance nulls restriction fields and appends history/audit; availability is derived again.

Stage vocabulary: REPORTED -> VERIFIED -> FOR_REPAIR -> REPAIRED -> CLOSED. Four classification values: normal_wear, existing_damage, tenant_caused, undetermined. Admin uses the same guards; no separate service or maintenance role.

Sources: [UC-04..UC-06](../01-requirements/use-cases.md); [rulings](schema-rulings.md); [catalog](constraints-index.md). The SVG/DOT damage-flow export is a documentation render, not a live demo.
