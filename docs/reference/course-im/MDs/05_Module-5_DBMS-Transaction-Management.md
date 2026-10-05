# Module 5: DBMS Transaction Management

## Introduction

Transaction management is a crucial aspect of database management systems (DBMS) that ensures data integrity, consistency, and reliability during concurrent operations. A transaction represents a sequence of operations performed as a single logical unit of work. Effective transaction management is vital for maintaining the ACID properties of transactions, which guarantee the reliability of database transactions.

## Learning Objectives

By the end of this module, students will be able to:
- Understand the fundamental concepts of transactions and transaction management.
- Explain the ACID properties and their importance in database transactions.
- Implement transaction control commands in SQL.
- Apply concurrency control mechanisms to manage simultaneous transactions.
- Describe and implement recovery techniques to handle transaction failures.

## Discussions

### 1. Transactions and ACID Properties

#### Description
A transaction is a sequence of operations performed as a single logical unit of work. The ACID properties ensure that transactions are processed reliably:
- **Atomicity:** Ensures that a transaction is either fully completed or fully aborted.
- **Consistency:** Guarantees that a transaction takes the database from one consistent state to another.
- **Isolation:** Ensures that transactions do not interfere with each other.
- **Durability:** Ensures that once a transaction is committed, it will persist even in case of a system failure.

#### Example:
Consider a bank transfer between two accounts. The transaction must ensure that the amount is deducted from one account and added to another without any intermediate inconsistencies.

### 2. Transaction Control Commands

#### Description
SQL provides commands to manage transactions:
- `BEGIN TRANSACTION`: Starts a new transaction.
- `COMMIT`: Saves all changes made during the transaction.
- `ROLLBACK`: Reverts all changes made during the transaction if an error occurs.

#### Example:
```sql
BEGIN TRANSACTION;
UPDATE Account SET Balance = Balance - 100 WHERE AccountID = 1;
UPDATE Account SET Balance = Balance + 100 WHERE AccountID = 2;
COMMIT;
```

If any error occurs during the updates, you can use:
```sql
ROLLBACK;
```

### 3. Concurrency Control

#### Description
Concurrency control mechanisms are used to manage simultaneous transactions to avoid conflicts and ensure database integrity.
- **Locks:** Mechanisms to control access to data.
  - **Shared Locks:** Allow multiple transactions to read but not modify the data.
  - **Exclusive Locks:** Allow only one transaction to modify the data.
- **Two-Phase Locking (2PL):** Ensures serializability by dividing the locking process into two phases: growing and shrinking.

#### Example:
If two transactions attempt to update the same record simultaneously, locks prevent one transaction from interfering with the other.

### 4. Recovery Techniques

#### Description
Recovery techniques restore the database to a consistent state after a failure.
- **Log-Based Recovery:** Uses logs to track changes and revert to a consistent state if a failure occurs.
- **Checkpointing:** Periodically saves the state of the database to reduce recovery time.

#### Example:
If a system crash occurs, the database can use the log to redo committed transactions and undo uncommitted ones to restore consistency.

---

## Examples

### 1. Transaction Example with Rollback
```sql
BEGIN TRANSACTION;
UPDATE Orders SET Status = 'Shipped' WHERE OrderID = 123;
-- Assuming an error occurs
ROLLBACK;
```

### 2. Concurrency Control with Locks
```sql
-- Transaction 1
BEGIN TRANSACTION;
SELECT * FROM Inventory WHERE ItemID = 1 FOR UPDATE;
-- Performs operations
COMMIT;

-- Transaction 2
BEGIN TRANSACTION;
SELECT * FROM Inventory WHERE ItemID = 1;
-- Waiting for Transaction 1 to release the lock
COMMIT;
```

---

## Assessments

### Assessment 1: Multiple Choice Questions

1. Which of the following is NOT an ACID property?  
   a. Atomicity  
   b. Consistency  
   c. Durability  
   d. Availability  

2. What command is used to permanently save changes made in a transaction?  
   a. BEGIN  
   b. COMMIT  
   c. ROLLBACK  
   d. SAVEPOINT  

3. Which type of lock allows multiple transactions to read but not modify data?  
   a. Exclusive Lock  
   b. Shared Lock  
   c. Write Lock  
   d. Read Lock  

4. What technique is used to restore a database to a consistent state after a crash?  
   a. Checkpointing  
   b. Encryption  
   c. Compression  
   d. Normalization  

---

### Assessment 2: SQL Query Exercises

1. Write a SQL script to start a transaction, update a record, and then commit the transaction.
2. Write a SQL script that uses ROLLBACK in case of an error during a transaction.

---

### Assessment 3: Case Study

**Case Study:**  
Consider a banking system where a transfer of funds between two accounts needs to be processed. Write a SQL transaction script that ensures atomicity and consistency.

---

## Rubrics for Assessment

| Criteria | Excellent (5) | Good (4) | Satisfactory (3) | Needs Improvement (2) | Unsatisfactory (1) |
|---|---|---|---|---|---|
| **Correctness** | All solutions are correct and demonstrate a thorough understanding | Most solutions are correct with minor errors | Solutions are mostly correct but with some errors | Several solutions are incorrect or partially correct | Most solutions are incorrect or demonstrate poor understanding |
| **Application of Concepts** | Effectively applies transaction management concepts with no errors | Good application of concepts with minor issues | Satisfactory application of concepts with some errors | Limited application of concepts with several errors | Poor application of concepts and understanding |
| **Clarity and Readability** | Solutions are well-documented and clear | Solutions are mostly clear with minor issues | Solutions are somewhat clear but lack detail | Solutions lack clarity and sufficient documentation | Solutions are unclear and poorly documented |
| **Complexity and Depth** | Demonstrates deep understanding and ability to handle complex scenarios | Good understanding and ability to handle most scenarios | Satisfactory understanding with some ability to handle complex scenarios | Limited understanding with difficulty in handling complex scenarios | Minimal understanding and inability to handle complex |

## Sources

### Books
- Silberschatz, Abraham, Henry Korth, and S. Sudarshan. *Database System Concepts*. 7th ed., McGraw-Hill Education, 2019.
- Date, C.J. *An Introduction to Database Systems*. 8th ed., Pearson Education, 2004.

### Online Resources
- W3Schools. "SQL Transactions." *W3Schools*, www.w3schools.com/sql/sql_transactions.asp
- Microsoft. "Transaction Management in SQL Server." *Microsoft Docs*, docs.microsoft.com/en-us/sql/t-sql/statements/begin-transaction-transact-sql

### YouTube Videos
- ProgrammingKnowledge. "SQL Transactions Tutorial." www.youtube.com/watch?v=chzUfnclPq8
- DataCamp. "Introduction to SQL Transactions." www.youtube.com/watch?v=6Mlu9iK3tD0

### Academic Articles
- Bernstein, Philip A., and Nathan Goodman. "Concurrency Control in Distributed Database Systems." *ACM Computing Surveys*, vol. 13, no. 2, 1981, pp. 185-221.
- Garcia-Molina, Hector, Jeffrey D. Ullman, and Jennifer Widom. *Database Systems: The Complete Book*. 3rd ed., Pearson Education, 2020.

---

