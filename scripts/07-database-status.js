const database = db.getSiblingDB("studentDB");

print("========================================");
print("Homework69 - Database Status");
print("========================================");

const collections = database.getCollectionNames().sort();

print("\n1. Database information:");

printjson({
    database: database.getName(),
    mongoVersion: database.version(),
    totalCollections: collections.length,
    timestamp: new Date(),
});

// 2. Collection statistics

print("\n2. Collections:");

const collectionStatistics = [];

for (const name of collections) {
    const collection = database.getCollection(name);

    collectionStatistics.push({
        name,
        documents: collection.countDocuments(),
        indexes: collection.getIndexes().map((index) => ({
            name: index.name,
            key: index.key,
            unique: index.unique === true || index.name === "_id_",
        })),
    });
}

printjson(collectionStatistics);

// 3. Student statistics

print("\n3. Student assignments:");

if (collections.includes("assignments")) {
    const assignments = database.getCollection("assignments");

    printjson(
        assignments
            .find(
                {},
                {
                    _id: 0,
                    name: 1,
                    subject: 1,
                    score: 1,
                },
            )
            .sort({ score: -1 })
            .toArray(),
    );

    const statistics = assignments
        .aggregate([
            {
                $group: {
                    _id: null,
                    totalStudents: { $sum: 1 },
                    averageScore: { $avg: "$score" },
                    highestScore: { $max: "$score" },
                    lowestScore: { $min: "$score" },
                },
            },
            {
                $project: {
                    _id: 0,
                    totalStudents: 1,
                    averageScore: {
                        $round: ["$averageScore", 2],
                    },
                    highestScore: 1,
                    lowestScore: 1,
                },
            },
        ])
        .toArray();

    printjson(statistics[0] ?? null);
} else {
    print("Assignments collection is not initialized.");
}

// 4. Explain reports

print("\n4. Explain reports:");

if (collections.includes("query_explain_results")) {
    printjson(
        database.query_explain_results
            .find(
                {},
                {
                    _id: 0,
                    phase: 1,
                    createdAt: 1,
                    "explain.executionStats.nReturned": 1,
                    "explain.executionStats.totalDocsExamined": 1,
                    "explain.executionStats.totalKeysExamined": 1,
                    "explain.executionStats.executionTimeMillis": 1,
                },
            )
            .sort({ phase: 1 })
            .toArray(),
    );
} else {
    print("Explain reports are not available.");
}

// 5. Latest benchmark

print("\n5. Latest benchmark:");

if (collections.includes("benchmark_results")) {
    const latestBenchmark = database.benchmark_results
        .find(
            {},
            {
                _id: 0,
                createdAt: 1,
                summary: 1,
            },
        )
        .sort({ createdAt: -1 })
        .limit(1)
        .toArray();

    printjson(latestBenchmark[0] ?? null);
} else {
    print("Benchmark has not been executed.");
}

print("\n========================================");
print("Database status completed.");
print("========================================");
