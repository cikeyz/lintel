# Slide 1: Introduction to Data Modeling

Lesson 2

# Slide 2: What is Data Modeling?

# Slide 3: Definitions

- **Data Modeling**
  - Involves defining and organizing data structures to efficiently manage and retrieve information.
- **Entity-Relationship Diagram (ERD)**
  - Visual tool used to represent entities, attributes, and relationships within a database.
- **Normalization**
  - The process of organizing data to minimize redundancy and dependency.

# Slide 4: Why do we illustrate ERDs?

# Slide 5: When to draw ERDs

- **Database design**
  - Identify mistakes and design flaws, and make corrections before executing changes in the database.
- **Database debugging**
  - Easily locate entities, view their attributes and identify their relationships. This allows easier analysis of an existing database.
- **Aid in requirements gathering**
  - Depicts the high-level business objects of a system.

https://www.visual-paradigm.com/guide/data-modeling/what-is-entity-relationship-diagram/

# Slide 6: ERD Concepts

- **Entity**
  - A defineable thing or concept within a system (i.e. Person, Place).
  - Term used to define a **Table** in a diagram
  - **Entity Type** — a collection of entites that share common properties (i.e. Person[employee, student], Place[city, store])
- **Attribute**
  - A property or characteristic of the entity that holds it.
  - Could be **Required** or **Optional**

```
               +-----------------------+
               |        Student        | <--- Entity
               +-----------------------+
Attribute ---> | ID          | uuid    |
               | Name        | varchar |
               | Program     | enum    |
               +-----------------------+
```

> **[Diagram]: Entity and Attribute Structure**
> The diagram illustrates the visual representation of an entity and its attributes in an ERD using a "Student" table. The top block contains the entity name, and the rows below list each attribute alongside its data type.
> Key elements: Entity ("Student"), Attributes ("ID" with type "uuid", "Name" with type "varchar", "Program" with type "enum").
> Relationships/Flow: A red arrow labeled "Entity" points to the header "Student", and a red arrow labeled "Attribute" points to the "ID uuid" row, which is highlighted with a red outline.
> Notable: Demonstrates the mapping between conceptual entities/attributes and physical database tables/columns.

https://www.visual-paradigm.com/guide/data-modeling/what-is-entity-relationship-diagram/

# Slide 7: Cardinality

- Defines how entities are related to one another based on the number of possible associations.
- **Types**
  - **One-to-one Relationship**
    - A single instance of one entity is associated with exactly one instance of another entity, and vice-versa.
    - Example scenario: Each student is assigned one unique ID; Each ID belongs to only one employee.
  - **One-to-many**
    - A single instance of one entity can be linked to multiple instances of another entity, with the “many” side being associated with only one instance on the “one” side.
    - Example scenario: One customer can place multiple orders; Each order is placed by only one customer.
  - **Many-to-many**
    - Multiple instances of one entity are related to multiple instances of another.
    - Example scenario: A student can enroll in multiple courses; Each course can have many students enrolled.

```
-------------------One-to-one-------------------

-------------------One-to-many-----------------<

>------------------Many-to-many----------------<
```

> **[Diagram]: Cardinality Line Notations**
> The diagram illustrates the line notations used to represent cardinalities between entities. Plain line ends represent single associations ("one"), while crow's foot branchings represent multiple associations ("many").
> Key elements: One-to-one (plain line at both ends), One-to-many (plain line on left, branching crow's foot on right), Many-to-many (branching crow's foot at both ends).
> Relationships/Flow: Depicts the visual syntax used on relationship lines connecting two database entities.
> Notable: Standard crow's foot notation indicates multiplicity at the line endpoints.

https://creately.com/guides/cardinality-symbols/

# Slide 8: Ordinality

- Defines the necessity of a relationship in an ERD.
- **Types**
  - **Optional** — means that an entity instance may or may not be related to another entity.
    - Represented by a bar | or 1 near the entity
  - **Mandatory** — means that the existence of one entity requires the existence of at least one related entity.
    - Represented by a circle O or 0 near the entity

```
+------------+                         +------------+
|  Employee  | >|-------------------O< |  Project   |
+------------+                         +------------+
```

> **[Diagram]: Ordinality and Cardinality Between Employee and Project**
> The diagram illustrates relationship constraints between the Employee and Project entities. The line end near Employee features a crow's foot and a vertical bar (`>|`), while the line end near Project features an open circle and a crow's foot (`O<`).
> Key elements: "Employee" entity, "Project" entity, mandatory-many endpoint near Employee, optional-many endpoint near Project.
> Relationships/Flow: An employee can be associated with zero, one, or many projects. A project must be associated with one or many employees.
> Notable: The slide text associates Optional with a bar `|` or 1, and Mandatory with a circle `O` or 0.

An employee can have many or no projects.
A project must belong to at least one or many employees

https://creately.com/guides/cardinality-symbols/

# Slide 9: Simplified ERD Example

```
+---------------+              +---------------+              +---------------+
|    Student    |              |    Program    |              |    College    |
+---------------+              +---------------+              +---------------+
| ID            |              | ID            |              | ID            |
| Name          | >O---------|-| Name          | >----------|-| Name          |
| ProgramId     |              | CollegeId     |              |               |
+---------------+              +---------------+              +---------------+
```

> **[Diagram]: Simplified Multi-Table ERD**
> The diagram shows a three-entity schema consisting of Student, Program, and College tables with their respective attributes. Relationship lines indicate foreign key linkages and cardinalities across the entities.
> Key elements:
> - Student (ID, Name, ProgramId)
> - Program (ID, Name, CollegeId)
> - College (ID, Name)
> Relationships/Flow: Student connects to Program via ProgramId with an optional-many (`>O`) to one (`|`) cardinality. Program connects to College via CollegeId with a many (`>`) to one (`|`) cardinality.
> Notable: Illustrates chained foreign key relationships across three entities.

What cardinalities and ordinalities are present in the ERD?

# Slide 10: Integrity Constraints

- **Domain Constraint**
  - Define a set of rules for attributes (columns). They specify the datatype (e.g., string, integer) and conditions that the values in the attribute must follow.
    - **Data Type** — defines the kind of data that can be stored (e.g., integer, string).
    - **Constraints** — includes rules like NOT NULL, PRIMARY KEY, FOREIGN KEY, etc.
- **Entity or Key Integrity**
  - Ensures that each table has a primary key and that the primary key column is not null. This constraint ensures each row (tuple) in a table is uniquely identified.
- **Referential Integrity**
  - Is established between two tables to maintain data consistency.
  - Ensures that a foreign key in one table refers to a primary key in another table.

https://medium.com/technology-hits/understanding-data-integrity-in-databases-a-comprehensive-guide-128f451d16c2

# Slide 11: What is a Primary Key?

# Slide 12: What is a Foreign Key

# Slide 13: Modification Anomalies

- **Insertion Anomaly**
  - Occurs when we cannot insert data into a table without adding unnecessary or unrelated data.
- **Deletion Anomaly**
  - Occurs when removing some data unintentionally deletes important related data.
- **Update Anomaly**
  - Occurs when updating a single piece of data requires multiple changes, leading to inconsistency.

https://medium.com/@sitharosrey/understanding-insertion-deletion-and-update-anomalies-in-database-design-c2083e434a9d

# Slide 14: Normalization

- Database normalization is a database design principle for organizing data in an organized and consistent way.
- The main purpose of database normalization is to avoid complexities, eliminate duplicates, and organize data in a consistent way. In normalization, the data is divided into several tables linked together with relationships.
- **Normal Forms**
  - **First Normal Form (1NF)**
    - For a table to be in the first normal form, it must meet the following criteria:
      - a single cell must not hold more than one value (atomicity)
      - there must be a primary key for identification
      - no duplicated rows or columns
      - each column must have only one value for each row in the table
  - **Second Normal Form (2NF)**
    - The **1NF** only eliminates repeating groups, not redundancy. That’s why there is 2NF.
    - A table is said to be in 2NF if it meets the following criteria:
      - it’s already in 1NF
      - has no partial dependency. That is, all non-key attributes are fully dependent on a primary key.
  - **Third Normal Form (3NF)**
    - When a table is in 2NF, it eliminates repeating groups and redundancy, but it does not eliminate transitive partial dependency.
    - This means a non-prime attribute (an attribute that is not part of the candidate’s key) is dependent on another non-prime attribute. This is what the third normal form (3NF) eliminates.
    - So, for a table to be in 3NF, it must:
      - be in 2NF
      - have no transitive partial dependency.

https://www.freecodecamp.org/news/database-normalization-1nf-2nf-3nf-table-examples/

# Slide 15: Definitions

- **Functional Dependency**
  - A relationship that typically exists between two attributes such that with the help of one attribute we can get the values of another attribute. The attribute that is used for finding the values of other attributes is the **primary key**.
- **Partial Functional Dependency**
  - Occurs when primary key is formed using more than one attribute.This type of key also called as **composite key**.
- **Full Dependency**
  - When all non-primary attribute are dependent on whole primary key and they cannot be get defined using only partial part of primary key.
- **Transitive Dependency**
  - When any attribute does not require primary key and can easily get value using another non-primary attribute.

https://www.geeksforgeeks.org/dbms/partial-full-and-transitive-dependencies/

# Slide 16: Unnormalized Form

<!-- Table reconstructed from image — verify against source -->

| OrderId | OrderDate | CustomerId | CustomerName | CustomerAddress | ProductId | ProductDescription | ProductFinish | UnitPrice | OrderedQuantity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0001 | 02-Sep-2026 | 1020 | Irene’s Furniture Shop | Red St., CA | 7 | Dining Chair | Light Wood | $180 | 3 |
| *(merged with above)* | *(merged with above)* | *(merged with above)* | *(merged with above)* | *(merged with above)* | 5 | Dining Table | Light Wood | $300 | 1 |
| *(merged with above)* | *(merged with above)* | *(merged with above)* | *(merged with above)* | *(merged with above)* | 4 | Wine Rack | Pine | $320 | 1 |
| 0002 | 03-Sep-2026 | 3040 | Wendy’s Depot | SM Lane, NY | 11 | L-shaped Desk | Pine | $205 | 1 |
| *(merged with above)* | *(merged with above)* | *(merged with above)* | *(merged with above)* | *(merged with above)* | 4 | Reclining Chair | Plastic | $120 | 1 |

Identify what makes this form unnormalized.

# Slide 17: First Normal Form (1NF)

| OrderId | OrderDate | CustomerId | CustomerName | CustomerAddress | ProductId | ProductDescription | ProductFinish | UnitPrice | OrderedQuantity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0001 | 02-Sep-2026 | 1020 | Irene’s Furniture Shop | Red St., CA | 7 | Dining Chair | Light Wood | $180 | 3 |
| 0001 | 02-Sep-2026 | 1020 | Irene’s Furniture Shop | Red St., CA | 5 | Dining Table | Light Wood | $300 | 1 |
| 0001 | 02-Sep-2026 | 1020 | Irene’s Furniture Shop | Red St., CA | 4 | Wine Rack | Pine | $320 | 1 |
| 0002 | 03-Sep-2026 | 3040 | Wendy’s Depot | SM Lane, NY | 11 | L-shaped Desk | Pine | $205 | 1 |
| 0002 | 03-Sep-2026 | 3040 | Wendy’s Depot | SM Lane, NY | 4 | Reclining Chair | Plastic | $120 | 1 |

# Slide 18

```
+---------+-----------+------------+--------------+-----------------+-----------+--------------------+---------------+-----------+-----------------+
| OrderId | OrderDate | CustomerId | CustomerName | CustomerAddress | ProductId | ProductDescription | ProductFinish | UnitPrice | OrderedQuantity |
+---------+-----------+------------+--------------+-----------------+-----------+--------------------+---------------+-----------+-----------------+
```

> **[Diagram]: Relation Schema Columns**
> Shows the ten columns of the unpartitioned order relation represented as horizontal blocks.
> Key elements: OrderId, OrderDate, CustomerId, CustomerName, CustomerAddress, ProductId, ProductDescription, ProductFinish, UnitPrice, OrderedQuantity.
> Relationships/Flow: A linear list of table attributes presented prior to identifying functional dependencies.
> Notable: Accompanied by a prompt to identify partial functional dependencies.

Identify the Partial Functional Dependencies

# Slide 19

```
                 +----------------- Partial Dependency -----------------+               +----------- Partial Dependency -----------+
                 |             |                  |                     |               |             |                          |
                 |             v                  v                     v               |             v                          v
+---------+-----------+------------+--------------+-----------------+-----------+--------------------+---------------+-----------+-----------------+
| OrderId | OrderDate | CustomerId | CustomerName | CustomerAddress | ProductId | ProductDescription | ProductFinish | UnitPrice | OrderedQuantity |
+---------+-----------+------------+--------------+-----------------+-----------+--------------------+---------------+-----------+-----------------+
     |                                                                   ^                                                           ^
     |                                                                   |                                                           |
     +-------------------------------------------------------------------+-----------------------------------------------------------+
                                                Full Dependency
```

> **[Diagram]: Dependency Diagram on Relation Attributes**
> The diagram maps out the partial and full functional dependencies across the relation's attributes using directional arrows.
> Key elements:
> - Left Partial Dependency: Red arrows originate from OrderId and point down to OrderDate, CustomerId, CustomerName, and CustomerAddress.
> - Right Partial Dependency: Red arrows originate from ProductId and point down to ProductDescription, ProductFinish, and UnitPrice.
> - Bottom Full Dependency: An orange line links OrderId and ProductId together, directing an arrow upward into OrderedQuantity.
> Relationships/Flow: Shows that OrderId and ProductId form a composite primary key. Attributes dependent on only one part of the composite key represent partial dependencies, while OrderedQuantity depends on both parts, representing full dependency.
> Notable: Red indicates partial dependencies above the relation; orange indicates full dependency below the relation.

# Slide 20: Second Normal Form (2NF)

```
+---------+-----------+-----------------+
| OrderId | ProductId | OrderedQuantity |
+---------+-----------+-----------------+

+-----------+--------------------+---------------+-----------+
| ProductId | ProductDescription | ProductFinish | UnitPrice |
+-----------+--------------------+---------------+-----------+

+---------+-----------+------------+--------------+-----------------+
| OrderId | OrderDate | CustomerId | CustomerName | CustomerAddress |
+---------+-----------+------------+--------------+-----------------+
```

> **[Diagram]: Decomposed Relations in Second Normal Form (2NF)**
> The diagram illustrates the relation split into three distinct tables to eliminate partial functional dependencies, achieving 2NF.
> Key elements:
> - Table 1: OrderId, ProductId, OrderedQuantity
> - Table 2: ProductId, ProductDescription, ProductFinish, UnitPrice
> - Table 3: OrderId, OrderDate, CustomerId, CustomerName, CustomerAddress
> Relationships/Flow: Non-key attributes dependent on ProductId alone are separated into Table 2; non-key attributes dependent on OrderId alone are separated into Table 3; attributes fully dependent on both OrderId and ProductId remain in Table 1.
> Notable: Resolves the partial dependencies identified in the previous step.

# Slide 21

```
+---------+-----------+-----------------+
| OrderId | ProductId | OrderedQuantity |
+---------+-----------+-----------------+

+-----------+--------------------+---------------+-----------+
| ProductId | ProductDescription | ProductFinish | UnitPrice |
+-----------+--------------------+---------------+-----------+

+---------+-----------+------------+--------------+-----------------+
| OrderId | OrderDate | CustomerId | CustomerName | CustomerAddress |
+---------+-----------+------------+--------------+-----------------+
```

> **[Diagram]: 2NF Relations Transitive Dependency Prompt**
> Re-displays the three 2NF relations as a basis for identifying remaining transitive dependencies.
> Key elements: Three relations containing order line items, product definitions, and order customer data.
> Relationships/Flow: Prepares the viewer to examine non-key attribute dependencies in Table 3.
> Notable: Accompanied by a prompt to identify transitive dependencies.

Identify the Transitive Dependencies

# Slide 22

```
+---------+-----------+-----------------+
| OrderId | ProductId | OrderedQuantity |
+---------+-----------+-----------------+

+-----------+--------------------+---------------+-----------+
| ProductId | ProductDescription | ProductFinish | UnitPrice |
+-----------+--------------------+---------------+-----------+

+---------+-----------+------------+--------------+-----------------+
| OrderId | OrderDate | CustomerId | CustomerName | CustomerAddress |
+---------+-----------+------------+--------------+-----------------+
                            |              ^              ^
                            +--------------+--------------+
                                  Transitive Dependency
```

> **[Diagram]: Identification of Transitive Dependency**
> The diagram highlights a transitive dependency present within the third relation. A red bracketed line originates at CustomerId and points upward to CustomerName and CustomerAddress.
> Key elements: Three 2NF tables, with a red directed arrow identifying CustomerId determining CustomerName and CustomerAddress.
> Relationships/Flow: In the third table, OrderId determines CustomerId, which in turn determines CustomerName and CustomerAddress, creating a transitive dependency (OrderId -> CustomerId -> CustomerName, CustomerAddress).
> Notable: Labeled "Transitive Dependency" beneath the third table.

# Slide 23: Third Normal Form (3NF)

```
+---------+-----------+-----------------+
| OrderId | ProductId | OrderedQuantity |
+---------+-----------+-----------------+

+-----------+--------------------+---------------+-----------+
| ProductId | ProductDescription | ProductFinish | UnitPrice |
+-----------+--------------------+---------------+-----------+

+---------+-----------+------------+
| OrderId | OrderDate | CustomerId |
+---------+-----------+------------+

+------------+--------------+-----------------+
| CustomerId | CustomerName | CustomerAddress |
+------------+--------------+-----------------+
```

> **[Diagram]: Relations in Third Normal Form (3NF)**
> The diagram displays four relations resulting from removing the transitive dependency identified in 2NF, achieving 3NF compliance.
> Key elements:
> - Table 1: OrderId, ProductId, OrderedQuantity
> - Table 2: ProductId, ProductDescription, ProductFinish, UnitPrice
> - Table 3: OrderId, OrderDate, CustomerId
> - Table 4: CustomerId, CustomerName, CustomerAddress
> Relationships/Flow: CustomerName and CustomerAddress have been separated into a dedicated customer table with CustomerId as its primary key, leaving CustomerId as a foreign key in the order table.
> Notable: Eliminates transitive dependencies so all non-key attributes depend only on primary keys.

# Slide 24: Final Tables

```
Order Table     +---------+-----------+-----------------+
                | OrderId | ProductId | OrderedQuantity |
                +---------+-----------+-----------------+

Product Table   +-----------+--------------------+---------------+-----------+
                | ProductId | ProductDescription | ProductFinish | UnitPrice |
                +-----------+--------------------+---------------+-----------+

Order Details   +---------+-----------+------------+
                | OrderId | OrderDate | CustomerId |
                +---------+-----------+------------+

Customer Table  +------------+--------------+-----------------+
                | CustomerId | CustomerName | CustomerAddress |
                +------------+--------------+-----------------+
```

> **[Diagram]: Final Normalized Tables with Entity Names**
> The diagram presents the final schema, assigning names to the four normalized tables resulting from the normalization process.
> Key elements:
> - Order Table: OrderId, ProductId, OrderedQuantity
> - Product Table: ProductId, ProductDescription, ProductFinish, UnitPrice
> - Order Details: OrderId, OrderDate, CustomerId
> - Customer Table: CustomerId, CustomerName, CustomerAddress
> Relationships/Flow: Assigns formal table names to each of the 3NF relation structures.
> Notable: The line-item relation is designated as "Order Table" and the order header relation is designated as "Order Details".