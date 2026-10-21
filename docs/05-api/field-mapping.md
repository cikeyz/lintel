# Lintel API Field Mapping

Date:2026-10-13. Version:1.0.0. Status: authored serializer/lookup contract; no backend mapper exists yet.

| Wire concept | Database truth / operation |
|---|---|
| Public resource code (including legacy id parameter names) | Lookup code/number in scoped SQL, use private BIGINT FK internally |
| User id / actor UUID | app_user.id; server supplies acting user, client cannot forge verification identity |
| registrationPropertyCode | tenant.registration_property_id plus permitted linked tenancy/self predicates |
| space union | Exactly one tenancy/rate unit/room/bed FK; whole ancestry checked |
| RestrictionTarget | Room or bed restriction triple only; no independent unit field |
| charge target individual | utility_charge.tenancy_id plus same unit/period eligibility |
| amountCentavos / currency PHP | NUMERIC(12,2) conversion only at DB boundary; integer arithmetic in billing |
| Regular/final statement | bill.kind and unique(cycle,tenancy,kind); final contains closing amounts only |
| DepositAppliedCentavos | Independent SUM deposit_settlement kind deposit_apply; never duplicate payment |
| Statement propertyAddressLine, propertyCity, stay (contract 1.13.0, ADR0033) | property.address_line and city through the bill's tenancy space leg; stay from the tenancy's one leg (unit_code; room_code and room_label; space_code and space_label), read at request time, never copied onto bill |
| Tenancy propertyCode, tenantName, transferredFromTenancyCode, transferredToTenancyCode (contract 1.17.0, ADR0037) | property.property_code through the tenancy's space leg; tenant.full_name; the other tenancy's tenancy_code of the ADR0025 D5 pair (occupancy_history transfer_out and transfer_in rows with one recorded_at, one tenant_id, upper(old stay) = lower(new stay)) when it is in the same property, else null; read at request time, nothing stored |
| Tenancy and Statement creditBalanceCentavos (contract 1.18.0, ADR0038) | sum over the tenancy's payment_credit rows of lintel_credit_open (amount minus credit_application minus credit_refund_part, migration 016), the bill's tenancy on a Statement; read at request time in the scoped statement, 0 when none, nothing stored |
| PreviousBalanceCentavos | Read aggregate of other outstanding bills, no new stored debt row |
| Inspection/baseline public codes | inspection and condition_record real FK provenance, matching tenancy/asset |
| conditionCodes on completion | Exact applicable-asset checklist checked in scoped service; empty only if no assets apply |
| attachmentRefs/evidenceRefs | Opaque private EV-UUID refs; scoped blob handling and verification snapshot |
| Restriction/availability/overdue | Stored clear/restricted triple; occupancy/availability/overdue derived |
| Public history snapshot | Stored immutable public codes/state; private snapshot IDs omitted from DTO |
| Query page/filter and total | Scope/filter inside SQL before count and page; stable ordering |
| dashboard propertyCode | Required single-property query; current grant scope checked before read |

Do not serialize credentials/session state, raw stored hashes, private keys, report data from another tenant or a public evidence URL. Use the live dictionary/catalog and wire rules; historical eventId/seq/kid/source_event_id and circular charge backlink are not restored by a mapper.
