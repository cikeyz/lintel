# Module 4: Advanced Structured Query Language (SQL)

## Introduction

To test the understanding of basic SQL concepts, the following assessments cover a range of topics including Data Definition Language (DDL), Data Manipulation Language (DML), and querying techniques. These exercises are designed to evaluate both theoretical knowledge and practical skills in SQL.

## Learning Objectives

By completing these assessments, students will:
- Demonstrate understanding of SQL syntax and commands.
- Apply SQL queries to create, read, update, and delete data.
- Utilize joins and subqueries to handle complex data retrieval.
- Perform data aggregation and filtering using SQL functions.
- Implement transaction control commands in SQL.

## Discussions

Advanced SQL encompasses a range of complex querying techniques and database management strategies that go beyond basic SELECT statements and CRUD operations. These advanced features enable users to perform intricate data manipulations, analyses, and optimizations. This discussion covers key aspects of advanced SQL, including joins, subqueries, aggregation, window functions, and optimization strategies.

### 1. Joins
Joins are used to combine rows from two or more tables based on a related column. Understanding different types of joins is essential for querying data spread across multiple tables.

- **INNER JOIN:** Returns records with matching values in both tables. It is the most commonly used join type.
```sql
SELECT Order.OrderID, Customer.FirstName
FROM Order
INNER JOIN Customer ON Order.CustomerID = Customer.CustomerID;
```

- **LEFT JOIN (LEFT OUTER JOIN):** Returns all records from the left table and the matched records from the right table. If there is no match, NULL values are returned for columns from the right table.
```sql
SELECT Customer.FirstName, Order.OrderID
FROM Customer
LEFT JOIN Order ON Customer.CustomerID = Order.CustomerID;
```

- **RIGHT JOIN (RIGHT OUTER JOIN):** Returns all records from the right table and the matched records from the left table. If there is no match, NULL values are returned for columns from the left table.
```sql
SELECT Order.OrderID, Customer.FirstName
FROM Order
RIGHT JOIN Customer ON Order.CustomerID = Customer.CustomerID;
```

- **FULL OUTER JOIN:** Returns all records when there is a match in either left or right table. If there is no match, NULL values are returned for columns from the table with no match.
```sql
SELECT Customer.FirstName, Order.OrderID
FROM Customer
FULL OUTER JOIN Order ON Customer.CustomerID = Order.CustomerID;
```

- **SELF JOIN:** A self-join is a regular join but the table is joined with itself.
```sql
SELECT A.EmployeeName AS Manager, B.EmployeeName AS Subordinate
FROM Employee A
INNER JOIN Employee B ON A.EmployeeID = B.ManagerID;
```

*Discussion:* Joins are critical for relational database operations where data is normalized and spread across multiple tables. They help in combining data logically and efficiently.

### 2. Subqueries
Subqueries (or nested queries) are queries embedded within another SQL query. They can be used in SELECT, INSERT, UPDATE, and DELETE statements.

- **Single-row subquery:** Returns a single row and column. Used with operators like `=`, `>`, `<`.
```sql
SELECT FirstName
FROM Customer
WHERE CustomerID = (SELECT CustomerID FROM Order WHERE OrderID = 1001);
```

- **Multi-row subquery:** Returns multiple rows and columns. Used with operators like `IN`, `ANY`, `ALL`.
```sql
SELECT FirstName
FROM Customer
WHERE CustomerID IN (SELECT CustomerID FROM Order WHERE TotalAmount > 100);
```

- **Correlated subquery:** Refers to columns from the outer query and is executed for each row of the outer query.
```sql
SELECT CustomerID, FirstName
FROM Customer C
WHERE EXISTS (SELECT 1 FROM Order O WHERE O.CustomerID = C.CustomerID AND O.TotalAmount > 100);
```

*Discussion:* Subqueries are useful for complex queries that require intermediate results. They enable a modular approach to querying and can simplify complex logic.

### 3. Aggregation Functions
Aggregation functions perform calculations on a set of values and return a single value. They are used to summarize and analyze data.

- **COUNT():** Returns the number of rows.
```sql
SELECT COUNT(*) FROM Order;
```

- **SUM():** Returns the sum of a numeric column.
```sql
SELECT SUM(TotalAmount) FROM Order;
```

- **AVG():** Returns the average value of a numeric column.
```sql
SELECT AVG(Price) FROM Product;
```

- **MAX():** Returns the maximum value of a column.
```sql
SELECT MAX(Price) FROM Product;
```

- **MIN():** Returns the minimum value of a column.
```sql
SELECT MIN(Price) FROM Product;
```

- **GROUP BY:** Groups rows that have the same values into summary rows.
```sql
SELECT CustomerID, COUNT(OrderID) AS NumberOfOrders
FROM Order
GROUP BY CustomerID;
```

- **HAVING:** Filters records that are grouped by the GROUP BY clause.
```sql
SELECT CustomerID, COUNT(OrderID) AS NumberOfOrders
FROM Order
GROUP BY CustomerID
HAVING COUNT(OrderID) > 5;
```

*Discussion:* Aggregation functions and grouping help in summarizing and analyzing data. They are essential for reporting and business intelligence tasks.

### 4. Window Functions
Window functions perform calculations across a set of table rows related to the current row. They differ from regular aggregate functions by returning a value for each row.

- **ROW_NUMBER():** Assigns a unique sequential integer to rows within a partition.
```sql
SELECT FirstName, ROW_NUMBER() OVER (PARTITION BY Department ORDER BY Salary DESC) AS Rank
FROM Employee;
```

- **RANK():** Assigns a rank to each row within a partition, with gaps between ranks if there are ties.
```sql
SELECT FirstName, RANK() OVER (PARTITION BY Department ORDER BY Salary DESC) AS Rank
FROM Employee;
```

- **DENSE_RANK():** Similar to RANK(), but without gaps between ranks.
```sql
SELECT FirstName, DENSE_RANK() OVER (PARTITION BY Department ORDER BY Salary DESC) AS Rank
FROM Employee;
```

- **SUM():** Calculates a cumulative sum.
```sql
SELECT OrderID, SUM(TotalAmount) OVER (PARTITION BY CustomerID ORDER BY OrderDate) AS RunningTotal
FROM Order;
```

*Discussion:* Window functions are powerful for advanced data analysis, such as ranking, running totals, and cumulative statistics. They allow more complex analytical queries within SQL.

### 5. SQL Optimization
SQL Optimization involves techniques to improve the performance of SQL queries.

- **Indexes:** Improve query performance by allowing fast access to rows. However, they can slow down insertions, updates, and deletions.
```sql
CREATE INDEX idx_customer_email ON Customer(Email);
```

- **Query Execution Plans:** Analyzing execution plans helps understand how SQL queries are executed and where bottlenecks may occur.
```sql
EXPLAIN SELECT * FROM Order WHERE OrderDate > '2024-01-01';
```

- **Avoiding Suboptimal Practices:** Avoiding practices like using `SELECT *` in production queries, and ensuring proper indexing.
- **Normalization vs. Denormalization:** Balance between normalization (reducing redundancy) and denormalization (improving read performance) based on query needs.

---

## Assessments

### Assessment 1: Complex Queries
#### 1.1 Query Exercise
**Question:** Write a SQL query to find the second highest salary from the Employee table.

### Assessment 2: Joins
#### 2.1 Query Exercise
**Question:** Write a SQL query to list all customers who have placed orders, including their name and the order date. Use INNER JOIN.

### Assessment 3: Subqueries
#### 3.1 Query Exercise
**Question:** Write a SQL query to find all products that have a price higher than the average price of all products.

### Assessment 4: Aggregation and Grouping
#### 4.1 Query Exercise
**Question:** Write a SQL query to get the total sales amount for each product category. Assume you have a Product table with a CategoryID and a SalesAmount column.

### Assessment 5: Window Functions
#### 5.1 Query Exercise
**Question:** Write a SQL query to rank employees within each department based on their salaries using the RANK() window function.

### Assessment 6: Optimization
#### 6.1 Query Exercise
**Question:** Analyze and optimize the following query to improve its performance. The query is designed to find customers who have placed more than 5 orders.

**Original Query:**
```sql
SELECT CustomerID, COUNT(OrderID) AS NumberOfOrders
FROM Order
GROUP BY CustomerID
HAVING COUNT(OrderID) > 5;
```

**Optimized Query:**
- Ensure proper indexing on CustomerID and OrderID for faster aggregation.
- The query is already optimal in terms of SQL syntax. Indexes on CustomerID can significantly improve performance for this query.

### Assessment 7: Advanced Joins
#### 7.1 Query Exercise
**Question:** Write a SQL query to find all customers who have not placed any orders. Use a LEFT JOIN and check for NULL values in the Order table.

### Assessment 8: Correlated Subqueries
#### 8.1 Query Exercise
**Question:** Write a SQL query to find employees whose salary is higher than the average salary of their respective departments.

### Assessment 9: Aggregation with Having Clause
#### 9.1 Query Exercise
**Question:** Write a SQL query to list the departments that have an average employee salary greater than $60,000.

### Assessment 10: Complex Window Functions
#### 10.1 Query Exercise
**Question:** Write a SQL query to calculate the running total of sales for each salesperson. Assume you have a Sales table with columns SalespersonID, SaleDate, and Amount.

---

### Rubrics

| Criteria | Excellent (5) | Good (4) | Fair (3) | Poor (1-2) | No Submission (0) |
|---|---|---|---|---|---|
| **Complex Query Construction** | Demonstrates mastery in constructing complex SQL queries using advanced features like subqueries, CTEs, and window functions with no errors | Constructs complex SQL queries correctly, with minor errors or inefficiencies | Constructs queries but may struggle with more advanced features, resulting in significant errors | Attempts complex queries but with major errors or failure to implement advanced features | No attempt or submission |
| **Query Optimization** | Applies query optimization techniques effectively, using indexes, query plans, and performance analysis tools with clear improvement in query performance | Shows good understanding of optimization techniques but may miss some opportunities for improvement. | Attempts optimization, but with limited success or understanding of techniques | Fails to apply optimization techniques or misapplies them, leading to poor performance | No attempt or submission |
| **Use of Stored Procedures & Functions** | Creates and utilizes stored procedure and functions skillfully, ensuring reusability and efficient database management | Correctly uses stored procedures and functions, but with minor issues in implementation or optimization | Implements stored procedures and functions, but with significant errors or inefficiencies | Attempts to use stored procedures and functions but with major errors or misunderstanding | No attempt or submission |
| **Handling Transactions & Concurrency** | Demonstrates excellent understanding of transactions, isolation levels, and concurrency control, ensuring data integrity and consistency. | Understand and applies transactions and concurrency control correctly, with minor issues | Shows basic understanding, but with some errors in handling transactions or concurrency issues | Fails to correctly implement transactions or concurrency control, leading to potential data issues | No Attempt or submission |
| **Advanced Data Manipulation (e.g. Pivot, Unpivot, Rollup)** | Skillfully uses advanced data manipulation techniques to transform and aggregate data as required by complex business scenarios | Uses advanced data manipulation techniques correctly, but may lack efficiency or clarity | Basic understanding of techniques, but with errors in implementation or interpretation | Attempts advanced data manipulation with little success or major errors | No attempt or submission |
| **Error Handling & Debugging** | Implements robust error handling in SQL code and demonstrates strong debugging skills to resolve complex issues. | Includes error handling and demonstrates good debugging skills, with minor omissions. | Attempts error handling and debugging, but with limited success or understanding. | Fails to implement proper error handling or struggles with debugging. | No attempt or submission. |
| **Documentation & Code Clarity** | Provides thorough, clear, and professional documentation and writes clean, readable SQL code with proper comments. | Documentation is clear and SQL code is mostly clean, with minor issues in readability or comments. | Basic documentation provided, but may lack clarity or detail; SQL code may be difficult to read. | Poor or incomplete documentation and unclear or messy SQL code. | No documentation or code provided. |

## Sources

### Books:
- Groff, James, and Paul Weiner. *SQL: The Complete Reference*. McGraw-Hill Education, 2010.
- Beaulieu, Alan. *Learning SQL*. O'Reilly Media, 2009.

### Online Resources:
- W3Schools. "SQL Joins." *W3Schools*, www.w3schools.com/sql/sql_join.asp. Accessed 1 Aug. 2024.
- W3Schools. "SQL Subqueries." *W3Schools*, www.w3schools.com/sql/sql_subqueries.asp. Accessed 1 Aug. 2024.
- SQLServerCentral. "Understanding SQL Window Functions." *SQLServerCentral*, www.sqlservercentral.com/articles/understanding-sql-window-functions. Accessed 1 Aug. 2024.

### YouTube Videos:
- The Net Ninja. "SQL Joins Tutorial." *YouTube*, 10 May 2019, www.youtube.com/watch?v=US5iLq0rXr4. Accessed 1 Aug. 2024.
- Data School. "Window Functions in SQL." *YouTube*, 12 Sep. 2018, www.youtube.com/watch?v=1i3DvsLs40Q. Accessed 1 Aug. 2024.

### Academic Articles:
- Date, C.J. *An Introduction to Database Systems*. 8th ed., Pearson Education, 2004.
- Meyer, P. "SQL Optimization Techniques." *Journal of Database Management*, vol. 20, no. 2, 2009, pp. 45-58.

### Official Documentation:
- Oracle. "SQL Language Reference." *Oracle Documentation*, docs.oracle.com/en/database/oracle/oracle-database/19/sqlrf/. Accessed 1 Aug. 2024.
- Microsoft. "SQL Server Documentation." *Microsoft Docs*, docs.microsoft.com/en-us/sql/sql-server/. Accessed 1 Aug. 2024.

---

