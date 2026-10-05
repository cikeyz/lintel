# Slide 1: DORMCARE

BSCPE 4-6 | CMPE 401 | DBMS

**DORMCARE**  
A Shared-Unit Property Condition, Damage, and Maintenance Management System

Group 5
- Espina, Ma. Kristina M.
- Gonzaga, Vince Harvey P.
- Jalandoni, Mark I.
- Manglicmot, Leonard D.

---

# Slide 2: The Setting

### The Enviroment We are Solving For

- Condominium units rented to students — not a traditional dormitory
- One unit can have 1 to 6 tenants in different arrangements
- Rooms differ in capacity and amenities — even within the same unit
- Tenants change frequently — different people occupy the same space over time
- All tenants share common areas — living room, kitchen, bathroom

---

# Slide 3: The Problem

### Why Property Condition Tracking Fails Manually

- What property was damaged?
- Was the damage there before the current tenant moved in?
- Who was occupying the space when the damage occurred?
- Is it normal wear or tenant-caused?
- Has the same asset been reported broken repeatedly?
- Is a vacant room actually ready for the next tenant?

**Without a system, the landlord has no reliable history — and no accountability.**

---

# Slide 4: The System

### Property and Asset Records

The system registers room-specific and shared assets such as beds, cabinets, doors, windows, air conditioners, lights, outlets, refrigerators, tables, sinks, and other landlord-managed property. Each asset is associated with a unit, bedroom, or common area. The system stores current condition and historical condition records, and maintains repair and maintenance history without deleting previous records.

---

# Slide 5: The System

### Damage Reporting Workflow

DORMCARE uses a structured, status-driven workflow:

```text
(DORMCARE) --> (VERIFIED) --> (FOR REPAIR) --> (REPAIRED) --> (CLOSED)
```

> **[Diagram — Process]: Damage Reporting Workflow**  
> A horizontal five-stage linear workflow outlining the status progression for handling damage reports.  
> Key elements: DORMCARE, VERIFIED, FOR REPAIR, REPAIRED, and CLOSED stages.  
> Relationships/Flow: A damage report initiates at the system entry stage (labeled DORMCARE), advances sequentially through verification, assignment for repair, completion of repair, and ends at final closure.  
> Notable: The initial stage is labeled with the system name "DORMCARE" rather than "Reported" or "Submitted."

- A tenant or landlord submits a structured damage/issue report
- The report records the unit, room/common area, asset, issue category, description, date, and optional photo evidence
- The landlord or authorized staff verifies the issue
- Repair action and cost are recorded
- The case is closed only after repair or an authorized resolution

---

# Slide 6: The System

### Damage Classification

| Classification | Meaning |
|---|---|
| Normal Wear | Property deterioration not automatically attributed to a tenant |
| Existing Damage | Condition already recorded before the current tenancy |
| Tenant-Caused Damage | May become chargeable only after landlord/authorized verification |
| Undetermined | Requires inspection before responsibility is recorded |

**DORMCARE records and tracks the classification.**

---

# Slide 7: The System

### Damage Classification

| Classification | Meaning |
|---|---|
| Normal Wear | Property deterioration not automatically attributed to a tenant |
| Existing Damage | Condition already recorded before the current tenancy |
| Tenant-Caused Damage | May become chargeable only after landlord/authorized verification |
| Undetermined | Requires inspection before responsibility is recorded |

**DORMCARE records and tracks the classification.**

---

# Slide 8: The System

### Move-In / Move-Out Condition Records

**Move-In:**
- Condition checklist by room/space and assigned assets
- Optional photos for important condition records
- Creates the baseline for future comparison

**Move-Out:**
- Move-out inspection request (can be triggered by RENTRACK)
- Comparison of initial and final condition
- Verified damage charge, if applicable, sent to RENTRACK

This is especially useful for shared rooms because the database can identify which tenants occupied a room or bed space during the relevant period instead of relying only on current occupants.

---

# Slide 9: The System

### Recurring Maintenance Detection

The system identifies repeated problems using simple database rules, not artificial intelligence.

**Rule:** If the same asset and issue category are reported 3 or more times within 6 months, DORMCARE flags the asset for landlord review.

**Examples:**
- Repeated clogged sink reports
- Recurring air-conditioner malfunction
- Repeated electrical outlet issues
- Repeated door-lock or cabinet damage

**This helps landlords decide whether to replace an asset rather than keep repairing it.**

---

# Slide 10: The System

### Preventive Maintenance

- Configure recurring maintenance schedules for landlord-managed assets
- System auto-generates upcoming maintenance tasks
- Marks overdue maintenance for landlord attention
- Keeps completed maintenance records and next-due dates

---

# Slide 11: Database Design

| Entity | Purpose |
|---|---|
| Property Reference | Reference to the condo building |
| Unit / Room Reference | Reference to specific unit, room, or common area |
| Property Asset | Individual asset record (bed, AC, door, etc.) |
| Condition Record | Snapshot of an asset's condition at a point in time |
| Damage Report | Structured report of an issue or damage |
| Inspection | Move-in or move-out inspection record |
| Repair | Repair action and cost for a damage report |
| Maintenance Schedule | Recurring schedule for preventive maintenance |
| Maintenance Task | Auto-generated task from a schedule |
| Issue Category | Classification of issue types (plumbing, electrical, etc.) |
| Damage Classification | Normal wear / Existing / Tenant-caused / Undetermined |
| Verified Charge | Confirmed chargeable amount sent to RENTRACK |
| Restriction / Clearance | Room/space availability status sent to RENTRACK |
| Repair History | Complete log of all past repairs per asset |

---

# Slide 12: The Scope

- Landlord/admin accounts and basic role-based access
- Property asset and condition records
- Damage reporting and inspection
- Repair and preventive-maintenance records
- Verified damage-charge integration with RENTRACK
- Maintenance-based room/space restriction and clearance
- REST API integration between the two systems
- Basic dashboards and historical reports

---

# Slide 13: The Limitations

**Not Included:**

- Does not automatically determine legal responsibility for property damage
- No hardware, smart meters, or IoT sensors required
- Does not replace condominium administration or legal rental agreements
- No advanced AI unless a later requirement justifies it

---

# Slide 14: Thank You