# Module 3: Structured Query Language (SQL)

## Introduction

Structured Query Language (SQL) is the standard language for relational database management systems (RDBMS). SQL is used to perform various operations on the data stored in a database such as querying, updating, inserting, and deleting data.

## Learning Objectives

By the end of this lecture, students will be able to:
- Understand the purpose and basic syntax of SQL.
- Write SQL queries to create, read, update, and delete database records.
- Utilize SQL for complex queries involving multiple tables.
- Apply SQL functions for data analysis and transformation.
- Implement database transactions to ensure data integrity.

## Discussions

### SQL Basics

#### Data Definition Language (DDL)
DDL commands define and manage the database structure or schema. Common DDL commands include:
1. **CREATE:** Create a new table or database.
2. **ALTER:** Modify an existing database object, such as a table.
3. **DROP:** Delete objects from the database.

##### Example: Creating a Table
```sql
CREATE TABLE Customer (
    CustomerID INT PRIMARY KEY,
    FirstName VARCHAR(50),
    LastName VARCHAR(50),
    Email VARCHAR(100) UNIQUE,
    Phone VARCHAR(20),
    Address VARCHAR(200)
);
```

##### Example: Altering a Table
```sql
ALTER TABLE Customer ADD BirthDate DATE;
```

##### Example: Dropping a Table
```sql
DROP TABLE Customer;
```

#### Data Manipulation Language (DML)
DML commands manipulate the data stored in the database. Common DML commands include:
a. **INSERT:** Add new data into a table.  
b. **SELECT:** Retrieve data from a table.  
c. **UPDATE:** Modify existing data within a table.  
d. **DELETE:** Remove data from a table.  

##### Example: Inserting Data
```sql
INSERT INTO Customer (CustomerID, FirstName, LastName, Email, Phone, Address)
VALUES (1, 'Alice', 'Wonder', 'alice@wonder.com', '555-1111', '789 Elm Street');
```

##### Example: Selecting Data
```sql
SELECT FirstName, LastName, Email FROM Customer;
```

##### Example: Updating Data
```sql
UPDATE Customer SET Email = 'alice.wonder@wonder.com' WHERE CustomerID = 1;
```

##### Example: Deleting Data
```sql
DELETE FROM Customer WHERE CustomerID = 1;
```

#### Data Control Language (DCL)
DCL commands control access to data within the database. Common DCL commands include:
- **GRANT:** Give users access privileges to the database.
- **REVOKE:** Take back users' access privileges.

##### Example: Granting Privileges
```sql
GRANT SELECT, INSERT ON Customer TO user1;
```

##### Example: Revoking Privileges
```sql
REVOKE SELECT, INSERT ON Customer FROM user1;
```

#### Transaction Control Language (TCL)
TCL commands manage transactions in the database. Common TCL commands include:
1. **COMMIT:** Save changes made during the current transaction.
2. **ROLLBACK:** Undo changes made during the current transaction.
3. **SAVEPOINT:** Set a point within a transaction to which you can later roll back.

##### Example: Committing a Transaction
```sql
BEGIN TRANSACTION;
UPDATE Customer SET Email = 'newemail@domain.com' WHERE CustomerID = 1;
COMMIT;
```

##### Example: Rolling Back a Transaction
```sql
BEGIN TRANSACTION;
UPDATE Customer SET Email = 'invalidemail' WHERE CustomerID = 1;
ROLLBACK;
```

---

## Assessments

### Assessment 1: Multiple Choice Questions

1. What does SQL stand for?  
   a. Structured Query List  
   b. Simple Query Language  
   c. Structured Query Language  
   d. Simple Query List  

2. Which SQL statement is used to extract data from a database?  
   a. GET  
   b. OPEN  
   c. EXTRACT  
   d. SELECT  

3. Which SQL statement is used to update data in a database?  
   a. MODIFY  
   b. SAVE  
   c. UPDATE  
   d. INSERT  

4. Which SQL clause is used to filter records?  
   a. WHERE  
   b. HAVING  
   c. FILTER  
   d. SELECT  

5. Which SQL statement is used to delete data from a database?  
   a. REMOVE  
   b. DELETE  
   c. DROP  
   d. CUT  

6. Which of the following is a valid SQL comment?  
   a. `/* Comment */`  
   b. `// Comment`  
   c. `# Comment`  
   d. `; Comment`  

7. How do you select all columns from a table named 'Employees'?  
   a. `SELECT * FROM Employees;`  
   b. `SELECT ALL FROM Employees;`  
   c. `SELECT COLUMNS FROM Employees;`  
   d. `SELECT EMPLOYEES FROM *;`  

8. Which SQL function is used to calculate the total sum of a numeric column?  
   a. COUNT()  
   b. SUM()  
   c. AVG()  
   d. MAX()  

9. What is the purpose of the SQL GROUP BY clause?  
   a. To sort the result set  
   b. To group rows that have the same values in specified columns  
   c. To filter records  
   d. To rename a column  

10. What does the SQL JOIN clause do?  
    a. Combines columns from two or more tables  
    b. Creates a new table  
    c. Deletes a table  
    d. Updates a table  

---

### Assessment 2: SQL Query Exercises

#### Basic Queries
1. Select all customers' first names and email addresses from the 'Customer' table.
2. Insert a new product into the 'Product' table.
3. Update the phone number of the customer with CustomerID = 1.
4. Delete the product with ProductID = 3 from the 'Product' table.

#### Advanced Queries
1. Find the total number of orders placed by each customer.
2. Retrieve the list of products with their supplier names.

#### Complex Queries
1. List all customers who have placed more than 5 orders.
2. Calculate the total sales for each product.

---

### Assessment 3: Scenario-Based Task

#### Scenario
A small retail company has a database with the following tables: Customer, Product, Order, and OrderDetails. The company wants to perform various operations to enhance their business operations.

1. Create a SQL script to create the Customer table.
2. Insert a new customer into the Customer table.
3. Update the email address of the customer with CustomerID = 2.
4. Select all products with a price greater than $100.
5. Calculate the total number of orders and the total sales amount for each customer.

---

### Rubric for SQL Assessments

| Criteria | Excellent (5) | Good (4) | Satisfactory (3) | Needs Improvement (2) | Unsatisfactory (1) |
|---|---|---|---|---|---|
| **Understanding of SQL Syntax** | Demonstrates excellent understanding with no errors | Demonstrates good understanding with minor errors | Demonstrates satisfactory with some errors | Demonstrates limited understanding with several errors | Demonstrates poor understanding with many errors |
| **Correctness of SQL queries** | All queries are correct and return expected results | Most queries are correct with minor issues | Queries are mostly correct but some fail to return expected results | Several queries are incorrect or fail to execute | Most queries are incorrect and fail to execute |
| **Complexity of queries** | Uses advanced SQL features effectively | Uses advanced SQL features with minor issues | Uses basic SQL features correctly | Uses basic SQL features with errors | Fails to use SQL features correctly |
| **Use of SQL functions** | Uses SQL functions appropriately and effectively | Uses SQL functions appropriately with minor issues | Uses SQL functions with some errors | Uses SQL functions inappropriately or with many errors | Fails to use SQL functions |
| **Documentation and readability** | Queries are well-documented and easy to read | Queries are mostly well-documented | Queries are somewhat documented | Queries lack sufficient documentation | Queries are not documented and hard to read |

## Sources

### Books
- Forta, Ben. *SQL in 10 Minutes, Sams Teach Yourself*. Sams Publishing, 2019.
- Beaulieu, Alan. *Learning SQL*. O'Reilly Media, 2009.

### Online Tutorials
- W3Schools. *SQL Tutorial*. W3Schools, www.w3schools.com/sql
- Khan Academy. "SQL Course." *Khan Academy*, www.khanacademy.org/computing/computer-programming/sql. Accessed 1 Aug. 2024.

### YouTube Videos
- freeCodeCamp.org. "SQL Tutorial - Full Database Course for Beginners." *YouTube*, 25 Apr. 2018, www.youtube.com/watch?v=HXV3zeQKqGY. Accessed 1 Aug. 2024.
- The Net Ninja. "SQL Basics for Beginners." *YouTube*, 15 Oct. 2019, www.youtube.com/watch?v=5C2sv7-lFfM. Accessed 1 Aug. 2024.

---

