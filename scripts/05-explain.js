const database = db.getSiblingDB("studentDB");
const collection = database.getCollection("assignments");
const reports = database.getCollection("query_explain_results");

print("========================================");
print("Homework69 - Query Execution Analysis");
print("========================================");

const beforeReport = reports.findOne({
    phase: "before",
});

const afterReport = reports.findOne({
    phase: "after",
});

if (!beforeReport || !afterReport) {
    throw new Error("Explain reports not found. Run npm run db:indexes first.");
}

// Extract execution plan stages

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

// Extract execution metrics

function getMetrics(explain) {
    const stats = explain.executionStats;

    return {
        stages: getPlanStages(explain.queryPlanner.winningPlan),
        executionTimeMillis: stats.executionTimeMillis,
        documentsReturned: stats.nReturned,
        documentsExamined: stats.totalDocsExamined,
        keysExamined: stats.totalKeysExamined,
    };
}

const before = getMetrics(beforeReport.explain);
const after = getMetrics(afterReport.explain);

// 1. Before index

print("\n1. Before index creation:");

printjson(before);

// 2. After index

print("\n2. After index creation:");

printjson(after);

// 3. Performance comparison

const documentsReduction =
    before.documentsExamined > 0
        ? ((before.documentsExamined - after.documentsExamined) /
              before.documentsExamined) *
          100
        : 0;

const speedup =
    after.executionTimeMillis > 0
        ? before.executionTimeMillis / after.executionTimeMillis
        : null;

print("\n3. Performance comparison:");

printjson({
    sameResultCount: before.documentsReturned === after.documentsReturned,

    documentsBefore: before.documentsExamined,
    documentsAfter: after.documentsExamined,

    documentsReductionPercent: Number(documentsReduction.toFixed(2)),

    executionTimeBeforeMs: before.executionTimeMillis,
    executionTimeAfterMs: after.executionTimeMillis,

    speedup:
        speedup === null
            ? "Not measurable at millisecond resolution"
            : Number(speedup.toFixed(2)),

    collectionScan: before.stages.includes("COLLSCAN"),
    indexScan: after.stages.includes("IXSCAN"),
});

// 4. Covered query

print("\n4. Covered query analysis:");

const coveredExplain = collection
    .find({ name: /^A/ }, { _id: 0, name: 1 })
    .hint("name_1")
    .explain("executionStats");

const covered = getMetrics(coveredExplain);

printjson(covered);

printjson({
    coveredQuery:
        covered.documentsExamined === 0 && covered.documentsReturned > 0,

    documentsExamined: covered.documentsExamined,
    keysExamined: covered.keysExamined,
});

// 5. Save covered query report

reports.replaceOne(
    { phase: "covered" },
    {
        phase: "covered",
        query: "name starts with A, name-only projection",
        createdAt: new Date(),
        explain: coveredExplain,
    },
    { upsert: true },
);

print("\n========================================");
print("Query execution analysis completed.");
print("========================================");
