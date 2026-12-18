const database = db.getSiblingDB("studentDB");

const collection = database.getCollection("benchmark_assignments");

const reports = database.getCollection("benchmark_results");

const TOTAL_DOCUMENTS = 100000;
const BATCH_SIZE = 1000;
const ITERATIONS = 5;

const subjects = [
    "Mathematics",
    "Physics",
    "History",
    "Chemistry",
    "Computer Science",
];

print("========================================");
print("Homework69 - MongoDB Index Benchmark");
print("========================================");

// 1. Reset benchmark collection

print("\n1. Preparing benchmark collection:");

collection.drop();

// 2. Generate documents

print("\n2. Generating benchmark documents:");

const seedStartedAt = Date.now();

for (let offset = 0; offset < TOTAL_DOCUMENTS; offset += BATCH_SIZE) {
    const documents = [];

    for (
        let i = offset;
        i < Math.min(offset + BATCH_SIZE, TOTAL_DOCUMENTS);
        i++
    ) {
        const prefix = i % 100 === 0 ? "A" : "B";

        documents.push({
            name: `${prefix}_Student_${String(i).padStart(6, "0")}`,
            subject: subjects[i % subjects.length],
            score: 50 + (i % 51),
        });
    }

    collection.insertMany(documents);

    const inserted = offset + documents.length;

    if (inserted % 10000 === 0) {
        print(`Inserted: ${inserted}/${TOTAL_DOCUMENTS}`);
    }
}

printjson({
    totalDocuments: collection.countDocuments(),
    seedTimeMs: Date.now() - seedStartedAt,
});

// Benchmark query

const query = {
    name: /^A/,
};

// Extract query plan stages

function getPlanStages(plan) {
    const stages = new Set();

    function walk(value) {
        if (!value || typeof value !== "object") {
            return;
        }

        if (typeof value.stage === "string") {
            stages.add(value.stage);
        }

        for (const child of Object.values(value)) {
            walk(child);
        }
    }

    walk(plan);

    return [...stages];
}

// Median calculation

function median(values) {
    const sorted = [...values].sort((a, b) => a - b);

    const middle = Math.floor(sorted.length / 2);

    return sorted.length % 2 === 0
        ? (sorted[middle - 1] + sorted[middle]) / 2
        : sorted[middle];
}

// Run benchmark multiple times

function runBenchmark(label, hint, projection = {}) {
    print(`\n${label}`);

    // Warm-up query

    collection.find(query, projection).hint(hint).explain("executionStats");

    const measurements = [];

    for (let i = 0; i < ITERATIONS; i++) {
        const explain = collection
            .find(query, projection)
            .hint(hint)
            .explain("executionStats");

        const stats = explain.executionStats;

        const measurement = {
            iteration: i + 1,
            executionTimeMillis: stats.executionTimeMillis,
            documentsReturned: stats.nReturned,
            documentsExamined: stats.totalDocsExamined,
            keysExamined: stats.totalKeysExamined,
            stages: getPlanStages(explain.queryPlanner.winningPlan),
        };

        measurements.push(measurement);

        printjson(measurement);
    }

    const times = measurements.map((item) => item.executionTimeMillis);

    return {
        label,
        iterations: ITERATIONS,
        averageTimeMs: Number(
            (times.reduce((sum, time) => sum + time, 0) / times.length).toFixed(
                2,
            ),
        ),
        medianTimeMs: median(times),
        minTimeMs: Math.min(...times),
        maxTimeMs: Math.max(...times),
        documentsReturned: measurements[0].documentsReturned,
        documentsExamined: measurements[0].documentsExamined,
        keysExamined: measurements[0].keysExamined,
        stages: measurements[0].stages,
        measurements,
    };
}

// 3. Benchmark without index

const before = runBenchmark("3. Benchmark without index - COLLSCAN", {
    $natural: 1,
});

// 4. Create unique index

print("\n4. Creating unique index:");

const indexStartedAt = Date.now();

const indexName = collection.createIndex({ name: 1 }, { unique: true });

const indexCreationTimeMs = Date.now() - indexStartedAt;

printjson({
    indexName,
    indexCreationTimeMs,
});

// 5. Benchmark with index

const after = runBenchmark("5. Benchmark with index - IXSCAN", "name_1");

// 6. Covered query benchmark

const covered = runBenchmark("6. Covered query benchmark", "name_1", {
    _id: 0,
    name: 1,
});

// 7. Compare actual query results

const beforeNames = collection
    .find(query, { _id: 0, name: 1 })
    .hint({ $natural: 1 })
    .toArray()
    .map((document) => document.name)
    .sort();

const afterNames = collection
    .find(query, { _id: 0, name: 1 })
    .hint("name_1")
    .toArray()
    .map((document) => document.name)
    .sort();

const resultsMatch = JSON.stringify(beforeNames) === JSON.stringify(afterNames);

// 8. Calculate performance improvement

const documentsReduction =
    ((before.documentsExamined - after.documentsExamined) /
        before.documentsExamined) *
    100;

const speedup =
    after.medianTimeMs > 0 ? before.medianTimeMs / after.medianTimeMs : null;

const summary = {
    totalDocuments: TOTAL_DOCUMENTS,
    matchingDocuments: after.documentsReturned,
    iterations: ITERATIONS,
    indexCreationTimeMs,

    before: {
        stages: before.stages,
        averageTimeMs: before.averageTimeMs,
        medianTimeMs: before.medianTimeMs,
        documentsExamined: before.documentsExamined,
        keysExamined: before.keysExamined,
    },

    after: {
        stages: after.stages,
        averageTimeMs: after.averageTimeMs,
        medianTimeMs: after.medianTimeMs,
        documentsExamined: after.documentsExamined,
        keysExamined: after.keysExamined,
    },

    covered: {
        stages: covered.stages,
        averageTimeMs: covered.averageTimeMs,
        medianTimeMs: covered.medianTimeMs,
        documentsExamined: covered.documentsExamined,
        keysExamined: covered.keysExamined,
    },

    documentsReductionPercent: Number(documentsReduction.toFixed(2)),

    speedup: speedup === null ? null : Number(speedup.toFixed(2)),

    resultsMatch,
};

print("\n7. Benchmark summary:");

printjson(summary);

// 9. Save benchmark report

reports.insertOne({
    createdAt: new Date(),
    summary,
    before,
    after,
    covered,
});

// 10. Validate benchmark results

if (!resultsMatch) {
    throw new Error("Benchmark query results do not match.");
}

if (after.documentsReturned !== TOTAL_DOCUMENTS / 100) {
    throw new Error("Unexpected number of matching documents.");
}

if (after.documentsExamined >= before.documentsExamined) {
    throw new Error("Index did not reduce document scanning.");
}

if (covered.documentsExamined !== 0) {
    throw new Error("Covered query examined documents.");
}

print("\nAll benchmark validations passed.");

print("\n========================================");
print("MongoDB benchmark completed.");
print("========================================");
