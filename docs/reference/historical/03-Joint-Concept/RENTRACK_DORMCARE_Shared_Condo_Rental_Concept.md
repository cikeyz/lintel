# RENTRACK + DORMCARE

**Integrated Shared-Condominium Rental, Billing, and Property Management Ecosystem**

*Focused on condominium units operated as shared student accommodations*

---

## 1. Revised Project Direction

The original RENTRACK concept focused on rental equipment, reservations, damage reports, inspections, and maintenance. The revised project keeps the strong rental-operations and maintenance structure but changes the domain to condominium units that are operated as shared student accommodations. The project is intended for landlords or small property managers who handle units with different occupancy arrangements, such as solo studio renters, shared studio units, private rooms, shared bedrooms, and bed-space arrangements.

## 2. Specific Real-World Setting

The target setting is not a traditional dormitory building with identical rooms. It is a condominium environment where individual units are rented to students using different arrangements. One unit may have only one tenant, while another may have two to six occupants. A two-bedroom unit may place four occupants in the master's bedroom and one or two occupants in the second room. A three-bedroom unit may place four occupants in the master's bedroom and one occupant in each smaller room. Some rooms may have air-conditioning while others do not, even though all tenants share common spaces such as the living room, kitchen, and bathroom.

## 3. Core Problem

The main problem is the difficulty of consistently managing variable occupancy arrangements, recurring rent, shared utility allocation, tenant balances, and property condition when several tenants share one condominium unit but may occupy different rooms or bed spaces. Manual records can make it difficult for landlords to determine who occupies which space, what each tenant owes, how shared charges were divided, what property was damaged, who occupied the affected space at the time, and whether a vacant space is actually ready for another tenant.

## 4. Proposed Two-System Ecosystem

| System | Primary Focus | Primary User |
| --- | --- | --- |
| RENTRACK | Shared-unit rental, occupancy, rent, utility billing, payments, balances, and tenant statements | Landlord / property administrator |
| DORMCARE | Property condition, damage reports, inspections, repairs, maintenance, and verified damage charges | Landlord / maintenance administrator |

## 5. Group A - RENTRACK

Suggested title: RENTRACK: A Shared-Unit Rental, Occupancy, and Utility Billing Management System for Student-Oriented Condominium Rentals

RENTRACK is the landlord's operational and financial system. Its main purpose is to represent flexible rental spaces correctly and automate recurring billing based on actual occupancy and landlord-configured rules.

### 5.1 Flexible Property and Occupancy Structure

The database should support the following hierarchy:

- Property or condominium building
- Condominium unit
- Bedroom or studio space
- Bed space or rental space, when applicable
- Tenant
- Tenancy or occupancy record

The system should not assume that every tenant rents an entire unit. A tenant may rent an entire studio, share a studio, rent a private bedroom, share a bedroom, or occupy a specific bed space.

### 5.2 Example Unit Configurations

| Unit Type | Example Arrangement | Capacity | Special Notes |
| --- | --- | --- | --- |
| Studio | 1 solo tenant | 1 | May be air-conditioned |
| Studio | 2 shared occupants | 2 | Entire studio is shared |
| 2-bedroom | Master's BR: 4; Bedroom 2: 1 | 5 | Both rooms share living room/common areas |
| 2-bedroom | Master's BR: 4; Bedroom 2: 2 | 6 | Room capacities can differ |
| 3-bedroom | Master's BR: 4; Bedroom 2: 1; Bedroom 3: 1 | 6 | Some rooms may have AC and others may not |

### 5.3 Occupancy Management

- Assign tenants to an entire unit, bedroom, shared bedroom, or bed space.
- Store move-in date, expected move-out date, rental rate, deposit, and occupancy status.
- Preserve historical room and bed-space assignments when tenants transfer.
- Show occupancy at both unit and room/space level.
- Identify vacant, occupied, reserved if used, and maintenance-restricted spaces.
- Prevent occupancy beyond the configured capacity of a room or rental space.

Example: Unit 1205 may be 4/6 occupied even though the condominium unit itself is not vacant. The system should show that the master's bedroom has one available bed space while another private bedroom may already be full.

### 5.4 Monthly Rent Automation

For each active tenancy, RENTRACK can automatically generate recurring monthly rent charges based on the tenant's rental agreement. Payment status should be calculated from billing and payment transactions rather than manually typed.

- Automatically generate rent charges on the configured billing date.
- Track paid, partially paid, unpaid, and overdue balances.
- Record multiple payments against one billing statement.
- Carry valid unpaid balances to later statements when required.
- Keep a complete payment history and transaction reference.

### 5.5 Shared Utility Billing - Main Technical Focus

Utility allocation is one of the project's most important features because tenants may share the same unit while using different rooms and facilities. The system should not impose one universal sharing rule. The landlord configures the applicable allocation method, and RENTRACK applies it consistently and transparently.

| Charge Scope | Examples | Possible Allocation |
| --- | --- | --- |
| Unit-shared | Water, internet, common-area electricity | All active occupants of the unit |
| Room-shared | Bedroom air-conditioning or room-specific charge | Occupants of the affected room |
| Individual | Key replacement, verified individual damage, special charge | Specific tenant |

### 5.6 Configurable Utility Allocation Methods

- Included in rent - no separate tenant utility charge.
- Equal per occupant - divide the charge among active occupants.
- Room-based sharing - divide a room-specific charge only among occupants of that room.
- Occupancy-day allocation - weight the charge based on the number of days each tenant occupied the applicable space during the billing cycle.
- Fixed landlord-defined share - use a configured amount or percentage when the rental agreement specifies one.

The system should record the rule used for each calculation so that a tenant statement can show how a charge was derived. The project should not claim that one allocation method is legally or universally fair; it applies the landlord's configured rental policy.

### 5.7 Sample Billing Scenario

Example: Unit 1205 has six occupants. The master's bedroom has four occupants and an air conditioner, Bedroom 2 has one occupant and an air conditioner, and Bedroom 3 has one occupant without an air conditioner. If the landlord separates common electricity from room-specific AC charges, RENTRACK can calculate each tenant's share using the configured rules.

| Charge | Allocation Rule | Example Result |
| --- | --- | --- |
| Common electricity: PHP 3,000 | Equal among 6 occupants | PHP 500 each |
| Master's BR AC: PHP 2,400 | Equal among 4 room occupants | PHP 600 each |
| Bedroom 2 AC: PHP 900 | Assigned to Bedroom 2 occupant | PHP 900 |

Under this example policy, master's-bedroom occupants receive PHP 1,100 each in electricity charges, the Bedroom 2 tenant receives PHP 1,400, and the Bedroom 3 tenant receives PHP 500. These figures are examples only; actual rules and amounts are configured by the landlord.

### 5.8 Tenant Billing Statement

| Statement Item | Example Amount |
| --- | --- |
| Monthly rent | PHP 4,000 |
| Unit-shared electricity | PHP 500 |
| Room AC allocation | PHP 600 |
| Water | PHP 200 |
| Internet | PHP 250 |
| Previous balance | PHP 0 |
| Total due | PHP 5,550 |

## 6. Group B - DORMCARE

Suggested title: DORMCARE: A Shared-Unit Property Condition, Damage, and Maintenance Management System

DORMCARE focuses on the physical condition of rental spaces and shared property. Its purpose is to preserve condition histories across changing tenants, manage damage and repair workflows, and communicate verified financial consequences back to RENTRACK.

### 6.1 Property and Asset Records

- Register room-specific and shared assets such as beds, cabinets, doors, windows, air conditioners, lights, outlets, refrigerators, tables, sinks, and other landlord-managed property.
- Associate each asset with a unit, bedroom, or common area.
- Store current condition and historical condition records.
- Maintain repair and maintenance history without deleting previous records.

### 6.2 Damage Reporting Workflow

Suggested status flow:

REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED

- Tenant or landlord submits a structured damage/issue report.
- Record unit, room/common area, asset, issue category, description, date, and optional photo evidence.
- Landlord or authorized staff verifies the issue.
- Repair action and cost are recorded.
- The case is closed only after repair or an authorized resolution.

### 6.3 Damage Classification

| Classification | Meaning |
| --- | --- |
| Normal wear | Property deterioration not automatically attributed to a tenant. |
| Existing damage | Condition already recorded before the current tenancy. |
| Tenant-caused damage | May become chargeable only after landlord/authorized verification under the rental agreement. |
| Undetermined | Requires inspection before responsibility is recorded. |

### 6.4 Move-In and Move-Out Condition Records

DORMCARE should record the condition of assigned property at move-in and compare it with the condition at move-out. This is especially useful for shared rooms because the database can identify which tenants occupied a room or bed space during the relevant period instead of relying only on current occupants.

- Move-in condition checklist by room/space and assigned assets.
- Optional photos for important condition records.
- Move-out inspection request.
- Comparison of initial and final condition.
- Verified damage charge, if applicable, sent to RENTRACK.

### 6.5 Recurring Maintenance Detection

The system can identify repeated problems using simple database rules rather than artificial intelligence. For example, if the same asset and issue category are reported three or more times within six months, DORMCARE can flag the asset for landlord review.

- Repeated clogged sink reports.
- Recurring air-conditioner malfunction.
- Repeated electrical outlet issues.
- Repeated door-lock or cabinet damage.

### 6.6 Preventive Maintenance

- Configure recurring maintenance schedules for landlord-managed assets.
- Generate upcoming maintenance tasks automatically.
- Mark overdue maintenance.
- Keep completed maintenance records and next-due dates.

## 7. Integration Between RENTRACK and DORMCARE

Each group should maintain its own application and database. Integration should happen through REST APIs rather than allowing both groups to directly edit one shared database. This keeps both systems independently defendable.

### 7.1 Move-Out Integration Example

1. RENTRACK detects that a tenancy is ending and sends a move-out inspection request to DORMCARE.
2. DORMCARE retrieves the relevant unit/room/space reference and performs the condition comparison.
3. The landlord verifies any chargeable damage.
4. DORMCARE sends the verified charge and reference back to RENTRACK.
5. RENTRACK adds the approved charge to the tenant's final billing statement and records the settlement.

### 7.2 Maintenance Restriction Example

6. DORMCARE records a serious unresolved issue in a room or unit.
7. DORMCARE sends a maintenance restriction to RENTRACK.
8. RENTRACK prevents the affected rental space from being marked available for a new tenant.
9. After repair and clearance, DORMCARE sends a clearance update.
10. RENTRACK may return the space to AVAILABLE status.

## 8. Core Automation

11. Generate monthly rent charges for active tenancies.
12. Calculate utility allocations using configured rules.
13. Calculate balances from bills and payments.
14. Identify overdue balances and generate reminders.
15. Track expected move-out dates and request inspections.
16. Generate preventive-maintenance tasks.
17. Flag recurring maintenance or damage patterns using configurable thresholds.
18. Restrict rental-space availability while unresolved maintenance prevents occupancy.
19. Transfer verified damage charges from DORMCARE to RENTRACK.
20. Preserve historical occupancy, billing, condition, and repair records.

## 9. Suggested Database Entities

| RENTRACK | DORMCARE |
| --- | --- |
| Property | Property Reference |
| Unit | Unit/Room Reference |
| Room/Space | Property Asset |
| Bed/Rental Space | Condition Record |
| Tenant | Damage Report |
| Tenancy | Inspection |
| Rental Rate | Repair |
| Billing Cycle | Maintenance Schedule |
| Bill | Maintenance Task |
| Bill Item | Issue Category |
| Utility Charge | Damage Classification |
| Allocation Rule | Verified Charge |
| Utility Allocation | Restriction/Clearance |
| Payment | Repair History |
| Deposit/Settlement | |
| Occupancy History | |

## 10. Recommended Scope

### Included in the Prototype

- Landlord/admin accounts and basic role-based access.
- Configurable condominium unit, room, and bed-space structures.
- Tenant occupancy and tenancy history.
- Recurring rent generation.
- Shared and room-specific utility allocation.
- Payments, balances, and tenant statements.
- Property asset and condition records.
- Damage reporting and inspection.
- Repair and preventive-maintenance records.
- Verified damage-charge integration.
- Maintenance-based room/space restriction and clearance.
- Basic dashboards and historical reports.
- REST API integration between the two systems.

### Possible Future Enhancements

- Online payment-gateway integration.
- Public vacancy listing or applicant reservation portal.
- Automatic import of utility provider bills.
- Electronic rental agreements and digital signatures.
- Advanced forecasting of vacancies, collections, or maintenance demand.
- Multi-property owner portfolio analytics.

## 11. What the Project Should NOT Try to Do

- Do not turn the prototype into a public Airbnb-style property marketplace.
- Do not require hardware, smart meters, or IoT sensors.
- Do not automatically determine legal responsibility for property damage.
- Do not automatically decide which utility-sharing policy is universally fair.
- Do not claim that the prototype replaces condominium administration or legal rental agreements.
- Do not add advanced AI unless a later requirement clearly justifies it.

## 12. Why the Project Is Student-Friendly

The project is substantial but technically manageable for student developers. Most of the challenge comes from relational database design, billing formulas, configurable rules, historical records, status transitions, scheduled automation, and REST API integration. The teams can test the prototype using simulated units, tenants, utility bills, payments, and damage records. No hardware, paid API, large external dataset, or machine-learning model is required.

## 13. Suggested Demonstration Scenario

Create a sample property with several condominium units: one solo studio, one shared studio, one two-bedroom unit, and one three-bedroom unit. Configure different capacities and air-conditioning arrangements. Add tenants with different move-in dates and rental rates. Generate a monthly billing cycle, enter common and room-specific utility charges, and let RENTRACK calculate tenant statements. Then simulate a tenant move-out. RENTRACK requests a DORMCARE inspection; DORMCARE records a missing or damaged asset, the landlord verifies the charge, and the verified amount returns to RENTRACK for the final statement. Finally, show a room with unresolved maintenance being restricted from new occupancy until DORMCARE clears it.

## 14. Core Contribution / Defense Statement

RENTRACK + DORMCARE addresses the difficulty of managing condominium units used as shared student accommodations where rental arrangements, room capacities, utility responsibilities, and property use vary among tenants. RENTRACK manages flexible occupancy and transparent recurring billing, while DORMCARE preserves property-condition and maintenance histories across changing occupants. Their integration connects financial records with the actual condition and readiness of the rented space.

## 15. Simple Defense Answer: 'What problem are you actually solving?'

One condominium unit can contain different rental arrangements: a solo renter, shared studio occupants, private rooms, shared rooms, or bed spaces. Because the tenants still share common spaces and some utilities while other charges may apply only to a specific room, manual tracking can become inconsistent. Our project focuses on managing who occupies each rental space, how recurring rent and shared utilities are allocated, and how property condition and verified damage are tracked across changing tenants. The financial and occupancy functions are handled by RENTRACK, while property condition and maintenance are handled by DORMCARE.