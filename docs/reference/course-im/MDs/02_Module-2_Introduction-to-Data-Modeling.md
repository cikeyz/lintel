# Module 2: Introduction to Data Modeling

## Introduction

Data modeling is a crucial aspect of database design that involves defining and organizing data structures to efficiently manage and retrieve information. It serves as a blueprint for constructing a database and helps in translating business requirements into a structured format. Effective data modeling ensures data integrity, reduces redundancy, and improves database performance.

## Learning Objectives

- **Understand Data Models:** Recognize different types of data models and their purposes.
- **Entity-Relationship (ER) Models:** Learn to create and interpret ER diagrams.
- **Normalization:** Understand the process of normalization to reduce data redundancy.
- **Data Relationships:** Identify and define various types of relationships (one-to-one, one-to-many, many-to-many) between entities.
- **Schema Design:** Develop a conceptual schema based on business requirements.

## Discussions

1. **Data Models:**  
   Data models are abstract representations that define how data is structured and related. They include relational, hierarchical, network, and object-oriented models.  
   *Discussion Question:* What are the strengths and weaknesses of relational models compared to hierarchical models?

2. **ER Diagrams:**  
   ER diagrams are visual tools used to represent entities, attributes, and relationships within a database. They help in visualizing the structure and ensuring the design meets the requirements.  
   *Discussion Question:* How does the use of ER diagrams facilitate communication between database designers and stakeholders?

3. **Normalization:**  
   Normalization involves organizing data to minimize redundancy and dependency. It includes several normal forms, each addressing specific types of anomalies.  
   *Discussion Question:* What are the potential trade-offs of over-normalizing a database?

### 1. ER Diagram Creation Exercise Rubric
Create an ER diagram based on a provided business scenario. This assesses the ability to identify and represent entities, attributes, and relationships.  
**Total Points: 30**

| Criteria | Points |
|---|---|
| Correct Entities and Relationships | 15 |
| Accurate Attributes | 10 |
| Diagram Clarity and Presentation | 5 |

### 2. Normalization Exercise
Normalize an unnormalized table to the third normal form (3NF). This assesses understanding and application of normalization principles.  
**Total Points: 20**

| Criteria | Points |
|---|---|
| Correct Normalization Steps | 15 |
| Documentation of Changes | 5 |

### 3. Case Study Analysis
Analyze a case study with an existing ER diagram, critique it, and provide recommendations for improvement. This evaluates critical thinking and application of data modeling concepts.  
**Total Points: 40 points**

| Criteria | Points |
|---|---|
| Quality of Analysis | 15 |
| Effectiveness of Recommendations | 15 |
| Presentation and Justification | 10 |

### 4. Database Design Project
Design a complete database schema, including ER diagrams, schema definitions, and SQL scripts. This project assesses the ability to develop a robust database from requirements.  
**Total Points: 60 points**

| Criteria | Points |
|---|---|
| ER Diagram | 20 |
| Schema Definition | 15 |
| SQL Scripts | 15 |
| Documentation and Explanation | 10 |

### 5. Entity-Relationship Diagram Matching Exercise
Match given descriptions to their corresponding ER diagrams or vice versa. This tests understanding of ER diagram components and their relationships.  
**Total Points: 10 matches, 20 points**

| Criteria | Points |
|---|---|
| Correct Matches | 2 points each |

### 6. Normalization Analysis Report
Write a report analyzing a given database schema, identifying normalization issues, and suggesting improvements. This assesses the ability to critically evaluate and enhance database designs.  
**Total Points: 40 points**

| Criteria | Points |
|---|---|
| Identification of Issues | 15 |
| Recommendations for Improvement | 15 |
| Clarity and Organizations of Report | 10 |

---

## Assessments

### A. Data Modeling Concepts
This quiz tests your knowledge on fundamental data modeling concepts such as entities, attributes, relationships, normalization, and data models.

1. What is an entity in an ER diagram?  
   a. A set of attributes  
   b. A relationship between tables  
   c. A real-world object or concept represented in a database  
   d. A rule for data integrity  

2. Which of the following is a primary key in a database?  
   a. An attribute that uniquely identifies each record in a table  
   b. A foreign key that links two tables  
   c. An attribute that stores non-unique data  
   d. A column used for indexing  

3. In a relational database, what is the purpose of normalization?  
   a. To increase data redundancy  
   b. To decrease data integrity  
   c. To organize data to reduce redundancy and improve integrity  
   d. To create multiple copies of data  

4. What type of relationship is depicted when one entity is associated with many instances of another entity?  
   a. One-to-One  
   b. One-to-Many  
   c. Many-to-One  
   d. Many-to-Many  

5. What is a foreign key in a database schema?  
   a. A key used to encrypt data  
   b. A primary key in one table that is used to refer to the primary key in another table  
   c. An index that speeds up queries  
   d. A unique identifier for an entity  

6. Which normal form ensures that a table is free of transitive dependencies?  
   a. First Normal Form (1NF)  
   b. Second Normal Form (2NF)  
   c. Third Normal Form (3NF)  
   d. Boyce-Codd Normal Form (BCNF)  

7. In an ER diagram, what does a diamond shape represent?  
   a. An entity  
   b. An attribute  
   c. A relationship  
   d. A key  

8. What is an attribute in an ER diagram?  
   a. An object or concept represented in the database  
   b. A property or characteristic of an entity  
   c. A relationship between two entities  
   d. A unique identifier for an entity  

9. Which of the following is NOT a type of relationship in an ER diagram?  
   a. One-to-One  
   b. One-to-Many  
   c. Many-to-Many  
   d. Many-to-One-to-Many  

10. What is the purpose of an ER diagram in database design?  
    a. To execute SQL queries  
    b. To provide a visual representation of data and its relationships  
    c. To perform data normalization  
    d. To manage database transactions  

---

### B. ER Diagram Creation Exercise
Create an Entity-Relationship (ER) diagram for a given business scenario. The exercise tests the ability to identify entities, attributes, and relationships, and to represent them accurately in a diagram.

#### Business Scenario
You are tasked with designing an ER diagram for a small online bookstore. The bookstore needs to track information about customers, books, orders, and authors.
- Customers can place multiple orders.
- Books are written by multiple authors.
- Orders contain multiple books.
- Authors can write multiple books.

#### Entities and Attributes:
1. **Customer**
   - CustomerID (Primary Key)
   - Name
   - Email
   - Phone
2. **Book**
   - BookID (Primary Key)
   - Title
   - ISBN
   - Price
3. **Order**
   - OrderID (Primary Key)
   - OrderDate
   - CustomerID (Foreign Key)
4. **Author**
   - AuthorID (Primary Key)
   - Name
   - Bio

#### Relationships:
1. **Places:** A Customer places an Order.
2. **Contains:** An Order contains multiple Books.
3. **Writes:** An Author writes multiple Books.

1. **Order and Book:**
   - An Order can contain multiple Books.
   - A Book can appear in multiple Orders.
2. **Author and Book:**
   - An Author can write multiple Books.
   - A Book can be written by multiple Authors.

#### Normalization:
- The design ensures that each entity has a unique primary key.
- Relationships are clearly defined, and the diagram avoids redundancy by properly structuring entities and their attributes.

#### Diagram Tools
To create this ER diagram, you can use various tools like:
- Microsoft Visio
- Lucidchart
- Draw.io (now diagrams.net)
- ERDPlus

---

### C. Normalization Assessments

#### Assessment 1: Normalize a Table to 1NF
**Description:**  
Given the following table, normalize it to the First Normal Form (1NF):

**Table: Orders**

| OrderID | CName | CPhone | Prod1 | Prod2 | Prod1Price | Prod2Price |
|---|---|---|---|---|---|---|
| 001 | John Smith | 555-1234 | Widget A | Widget B | 10.00 | 15.00 |
| 002 | Jane Doe | 555-5678 | Widget C | NULL | 20.00 | NULL |

#### Assessment 2: Normalize a Table to 2NF
**Description:**  
Given the following table in 1NF, normalize it to the Second Normal Form (2NF):

**Table: OrderDetails**

| OrderID | ProductID | ProductName | Quantity | UnitPrice |
|---|---|---|---|---|
| 001 | P001 | Widget A | 2 | 10.00 |
| 001 | P002 | Widget B | 1 | 15.00 |
| 002 | P003 | Widget C | 5 | 20.00 |

#### Assessment 3: Normalize a Table to 3NF
**Description:**  
Given the following table in 2NF, normalize it to the Third Normal Form (3NF):

**Table: Employee**

| EmpID | EmpName | DeptID | DeptName | ManagerID |
|---|---|---|---|---|
| 101 | Alice | D01 | Sales | 200 |
| 102 | Bob | D01 | Sales | 200 |
| 103 | Carol | D02 | Marketing | 201 |

#### Assessment 4: Normalize a Table to BCNF
**Description:**  
Given the following table in 3NF, normalize it to Boyce-Codd Normal Form (BCNF):

**Table: CourseEnrollment**

| StudentID | CourseID | Instructor | Room |
|---|---|---|---|
| S001 | C101 | Dr. Smith | Room A |
| S002 | C101 | Dr. Smith | Room A |
| S003 | C102 | Dr. Jones | Room B |

#### Rubrics for Normalization Assessments

##### 1. Correct Identification of Normal Forms (20 points)
| Criteria | Points |
|---|---|
| Correctly Achieved 1NF | 5 points |
| Correctly Achieved 2NF | 5 points |
| Correctly Achieved 3NF | 5 points |
| Correctly Achieved BCNF | 5 points |

##### 2. Accuracy of Normalized Tables (15 points)
| Criteria | Points |
|---|---|
| Accurate Tables for Each Normal Form | 15 points |

##### 3. Clarity and Presentation (5 points)
| Criteria | Points |
|---|---|
| Clear and Well-Organized Tables | 5 points |

**Total Points: 40**

These assessments test the understanding and application of normalization principles, ensuring that students can effectively normalize data to various levels of normalization.

---

### D. Case Study Analysis

#### Case Study: University Course Enrollment System
**Scenario:**  
A university course enrollment system needs to manage information about students, courses, and instructors. The initial database design has the following table, which stores information about student enrollments:

**Table: Enrollment**

| EnrollmentID | StudentID | StudentName | StudentEmail | CourseID | CourseName | InstructorID |
|---|---|---|---|---|---|---|
| 1 | 1001 | Alice | alice@gmail.com | 2001 | Math 101 | 3001 |
| 2 | 1002 | Bob | bob@gmail.com | 2002 | History 101 | 3002 |
| 3 | 1001 | Alice | alice@gmail.com | 2002 | History 101 | 3002 |
| 4 | 1003 | Carol | carol@gmail.com | 2001 | Math 101 | 3001 |

The task is to normalize this table to 3NF and analyze the normalization process.

---

### E. Database Design Project

#### Project Overview
Design a relational database for an online retail store that tracks products, customers, orders, and suppliers. The goal is to create a normalized database schema, implement it in a relational database management system (RDBMS), and ensure the design adheres to the principles of data integrity and efficiency.

#### Learning Objectives
- Understand and apply the principles of database design.
- Normalize tables to 3NF.
- Implement the database schema in an RDBMS.
- Use SQL for database creation, modification, and querying.

#### Project Phases
1. Requirements Gathering
2. Conceptual Design (ER Diagram)
3. Logical Design (Normalization)
4. Physical Design (SQL Implementation)
5. Testing and Optimization

---

### F. Entity-Relationship
#### Entity-Relationship Diagram (ERD) for Online Retail Store
##### Entities and Relationships

**Entities:**
- Customer
- Product
- Order
- OrderDetails
- Supplier

#### Rubrics

| Criteria | Excellent (5) | Good (4) | Fair (3) | Poor(1-2) | No Submission (0) |
|---|---|---|---|---|---|
| **Understanding of Concepts** | Demonstrates an in-dept understanding of data modeling concepts, including advanced topics like normalization and ER diagrams. | Shows good understanding of basic concepts with minor errors or omissions | Basic understanding is demonstrated, but significant concepts are missing or misunderstood | Major misunderstandings of concepts or significant errors throughout | No submission or does not demonstrate understanding of basic concepts |
| **Application of Techniques** | Accurately applies data modeling techniques to complex scenarios, including appropriate use of tools | Applies techniques correctly, but with minor errors or in simpler contexts | Attempts to apply techniques, but with significant errors or in overly simple contexts | Fails to apply techniques correctly or does not attempt | No submission or no attempt to apply techniques |
| **Use of Tools (ERD, UML, etc)** | Skillfully uses data modeling tools to create clear, correct diagrams that effectively communicate the model | Uses tools effectively, but with minor errors or lack of clarity in diagrams | Uses tools, but diagrams contain significant errors or are unclear | Fails to use tools correctly or diagrams are incomprehensible | No submission or no attempt to use tools |
| **Documentation and Explanation** | Provides through and insightful explanations and documentation that enhance understanding of the model | Documentation is clear but may lack depth or insight | Basic documentation is provided but lacks clarity or detail | Poor or incomplete documentation that does not aid understanding | No Submission or no documentation provided |

## Sources

### Books
- *Data Modeling Made Simple* by Steve Hoberman
- *Data Modeling for the Business* by Steve Hoberman and Donna Burbank

### Online Source
- **Coursera - Data Warehouse Concepts, Design, and Data Integration**  
  This course covers the foundational concepts of data modeling and includes practical assignments.  
  Link: https://www.coursera.org/learn/dwdesign

### YouTube
- Introduction to Data Modeling  
  https://www.youtube.com/watch?v=OwQoj3GJfNY
- Data Modeling Tutorial  
  https://www.youtube.com/watch?v=cm8UBAXwjxY

### Citations
- Hoberman, S. (2015). *Data Modeling Made Simple*. Technics Publications.
- Hoberman, S., & Burbank, D. (2009). *Data Modeling for the Business*. Technics Publications.
- DataCamp. (2021). "A Beginner’s Guide to Data Modeling". Retrieved from DataCamp.
- Vertabelo. (2021). "The Ultimate Guide to Data Modeling". Retrieved from Vertabelo.

---

