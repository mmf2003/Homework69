# Homework69 — MongoDB Shell, Aggregation & Indexes

## Project Overview

This project demonstrates practical MongoDB database management using Mongo Shell (`mongosh`), including CRUD operations, aggregation pipelines, unique indexes, query execution analysis, and performance benchmarking.

All mandatory and optional homework assignments are implemented.

## Technologies

- MongoDB 8.0
- Mongo Shell (mongosh)
- Node.js
- JavaScript (ES Modules)
- Docker
- Docker Compose
- Node.js Test Runner
- Git & GitHub

## Features

### Database Management

- Create the `studentDB` database.
- Create the `assignments` collection.
- Insert five student documents.
- Find students with scores greater than 80.
- Increase a student's score by five points.
- Delete the student with the lowest score.
- Retrieve student names and scores using projection.

### Aggregation Pipeline

- Group students by subject.
- Calculate average scores.
- Filter subjects with average scores above 75.
- Calculate minimum, maximum, and total scores.
- Generate subject-level and overall statistics.

### Indexes and Uniqueness

- Create a unique index on the `name` field.
- Prevent duplicate student names.
- Handle duplicate key errors (E11000).
- Search for student names starting with `A`.
- Compare indexed and non-indexed queries.

### Query Performance

- Analyze queries using `explain("executionStats")`.
- Compare COLLSCAN and IXSCAN execution plans.
- Demonstrate covered queries.
- Measure execution time and document scanning.
- Store query execution reports.

### Performance Benchmark

- Generate 100,000 test documents.
- Insert documents in batches of 1,000.
- Perform five measurements per query scenario.
- Calculate average and median execution times.
- Compare query results before and after indexing.
- Store benchmark history.
- Preserve the original student collection.

## Project Structure

```text
Homework69/
├── scripts/
│   ├── 00-reset-database.js
│   ├── 01-init-database.js
│   ├── 02-crud-operations.js
│   ├── 03-aggregation.js
│   ├── 04-indexes.js
│   ├── 05-explain.js
│   ├── 06-benchmark.js
│   ├── 07-database-status.js
│   ├── 08-integration-tests.js
│   └── run-all.js
├── tests/
│   ├── assignments.test.js
│   └── configuration.test.js
├── .env.example
├── .gitignore
├── compose.yaml
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- Docker Desktop
- Docker Compose
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/mmf2003/Homework69.git
cd Homework69
```

Create a local `.env` file from `.env.example`.

Start Docker Desktop and run:

```bash
npm run docker:up
```

Check container status:

```bash
npm run docker:status
```

Verify the MongoDB connection:

```bash
npm run mongo:ping
```

### Run All Assignments

Execute all database operations:

```bash
npm run db:all
```

Execute all operations, including the performance benchmark:

```bash
npm run db:all:benchmark
```

The automated workflow resets the educational collections, initializes the database, performs CRUD operations, runs aggregation pipelines, creates indexes, analyzes query performance, and displays the final database status.

**Warning:** These commands recreate the `assignments` and `query_explain_results` collections. Use them only with the educational database.

## Available Commands

| Command                    | Description                          |
| -------------------------- | ------------------------------------ |
| `npm run docker:up`        | Start MongoDB container              |
| `npm run docker:down`      | Stop Docker services                 |
| `npm run docker:logs`      | Display container logs               |
| `npm run docker:status`    | Display container status             |
| `npm run mongo:shell`      | Open Mongo Shell                     |
| `npm run mongo:ping`       | Check MongoDB connection             |
| `npm run mongo:version`    | Display Mongo Shell version          |
| `npm run db:reset`         | Reset educational collections        |
| `npm run db:init`          | Initialize database                  |
| `npm run db:crud`          | Execute CRUD operations              |
| `npm run db:aggregation`   | Execute aggregation pipelines        |
| `npm run db:indexes`       | Create and validate indexes          |
| `npm run db:explain`       | Analyze query execution              |
| `npm run db:benchmark`     | Run performance benchmark            |
| `npm run db:status`        | Display database statistics          |
| `npm run db:all`           | Execute all assignment operations    |
| `npm run db:all:benchmark` | Execute full workflow with benchmark |
| `npm test`                 | Run all tests                        |
| `npm run test:integration` | Run Mongo Shell integration tests    |
| `npm run test:validation`  | Run Node.js validation tests         |
| `npm run test:coverage`    | Generate Node.js coverage report     |

## Database Collections

| Collection              | Description                      |
| ----------------------- | -------------------------------- |
| `assignments`           | Student assignment documents     |
| `query_explain_results` | Query execution analysis reports |
| `benchmark_assignments` | Performance benchmark documents  |
| `benchmark_results`     | Benchmark execution history      |

## Mongo Shell Examples

Connect to MongoDB:

```bash
npm run mongo:shell
```

Select the database:

```javascript
use studentDB
```

Find students with scores above 80:

```javascript
db.assignments.find({
    score: { $gt: 80 },
});
```

Update a student's score:

```javascript
db.assignments.updateOne(
    { name: "Andrew", score: { $lt: 85 } },
    { $inc: { score: 5 } },
);
```

Delete the student with the lowest score:

```javascript
db.assignments.findOneAndDelete({}, { sort: { score: 1, name: 1 } });
```

The deletion example modifies the collection. Run it only when reproducing the original assignment from its initial state.

Retrieve only names and scores:

```javascript
db.assignments.find({}, { _id: 0, name: 1, score: 1 });
```

### Aggregation

```javascript
db.assignments.aggregate([
    {
        $group: {
            _id: "$subject",
            averageScore: { $avg: "$score" },
        },
    },
    {
        $match: {
            averageScore: { $gt: 75 },
        },
    },
    {
        $sort: { averageScore: -1 },
    },
]);
```

### Unique Index

```javascript
db.assignments.createIndex({ name: 1 }, { unique: true });
```

### Indexed Search

```javascript
db.assignments
    .find({
        name: /^A/,
    })
    .hint("name_1");
```

### Query Execution Analysis

```javascript
db.assignments
    .find({
        name: /^A/,
    })
    .hint("name_1")
    .explain("executionStats");
```

### Covered Query

```javascript
db.assignments
    .find({ name: /^A/ }, { _id: 0, name: 1 })
    .hint("name_1")
    .explain("executionStats");
```

## Final Database Results

After completing CRUD operations:

| Name    | Subject     | Score |
| ------- | ----------- | ----: |
| Alice   | Mathematics |    92 |
| Charlie | Physics     |    88 |
| Andrew  | Mathematics |    87 |
| Bob     | Physics     |    78 |

### Overall Statistics

| Metric             | Result |
| ------------------ | -----: |
| Initial students   |      5 |
| Remaining students |      4 |
| Total subjects     |      2 |
| Total score        |    345 |
| Average score      |  86.25 |
| Highest score      |     92 |
| Lowest score       |     78 |

### Aggregation Results

| Subject     | Students | Average | Minimum | Maximum |
| ----------- | -------: | ------: | ------: | ------: |
| Mathematics |        2 |    89.5 |      87 |      92 |
| Physics     |        2 |      83 |      78 |      88 |

## Performance Benchmark Results

The benchmark uses 100,000 generated documents with a query selectivity of 1%.

| Metric                      | COLLSCAN | IXSCAN + FETCH | Covered Query |
| --------------------------- | -------: | -------------: | ------------: |
| Documents returned          |    1,000 |          1,000 |         1,000 |
| Documents examined          |  100,000 |          1,000 |             0 |
| Document scanning reduction | Baseline |            99% |          100% |

The benchmark demonstrates how indexes reduce the number of documents examined.

Actual execution times depend on hardware, Docker resource allocation, database caching, and system load.

To retrieve the latest benchmark results:

```javascript
db.benchmark_results
    .find({}, { _id: 0, createdAt: 1, summary: 1 })
    .sort({ createdAt: -1 })
    .limit(1);
```

## Testing

The project includes integration and validation tests.

Before running the complete test suite, initialize the database and generate benchmark data:

```bash
npm run db:all:benchmark
npm test
```

### Test Results

| Test Category             |   Tests |
| ------------------------- | ------: |
| MongoDB Integration Tests |      46 |
| Configuration Tests       |      55 |
| Database Validation Tests |      29 |
| **Total**                 | **130** |

Node.js validation test results:

```text
Tests:      84
Suites:     12
Passed:     84
Failed:     0
Cancelled:  0
Skipped:    0
Todo:       0
```

Integration tests execute real MongoDB operations in the isolated `studentDB_test` database.

Database validation tests verify the original educational database without modifying its documents.

### Code Coverage

```bash
npm run test:coverage
```

Node.js coverage applies to JavaScript executed by the Node.js test runner. Mongo Shell scripts run in a separate process and are validated through integration tests rather than the Node.js coverage report.

## Docker

The project uses the official MongoDB Docker image with:

- Persistent database storage.
- Read-only script mounting.
- MongoDB health checks.
- Automatic container restart.
- Dedicated Docker network.
- Localhost-only port binding.
- Log rotation.

Stop the environment:

```bash
npm run docker:down
```

Database data remains available in the persistent Docker volume.

## Assignment Completion

- [x] Create MongoDB database
- [x] Create assignments collection
- [x] Insert five student documents
- [x] Filter documents by score
- [x] Update student score
- [x] Delete student with lowest score
- [x] Implement projection
- [x] Implement aggregation pipeline
- [x] Filter aggregation results
- [x] Create unique index
- [x] Prevent duplicate names
- [x] Implement indexed prefix search
- [x] Compare query execution plans
- [x] Implement performance benchmark
- [x] Implement workflow automation
- [x] Implement automated testing
- [x] Configure Docker environment
- [x] Prepare project documentation

## Author

Alexandr

GitHub: https://github.com/mmf2003/Homework69.git
