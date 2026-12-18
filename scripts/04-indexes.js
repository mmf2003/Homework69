const database = db.getSiblingDB("studentDB");
const collection = database.getCollection("assignments");
const reports = database.getCollection("query_explain_results");

print("========================================");
print("Homework69 - Indexes and Uniqueness");
print("========================================");

if (collection.countDocuments() === 0) {
    throw new Error("Collection is empty. Run npm run db:init first.");
}

const query = {
    name: /^A/,
};

// 1. Existing indexes

print("\n1. Existing indexes:");

printjson(collection.getIndexes());

// 2. Explain before index creation

print("\n2. Query execution without name index:");

const nameIndex = collection
    .getIndexes()
    .find((index) => index.name === "name_1");

if (!nameIndex) {
    const beforeExplain = collection.find(query).explain("executionStats");

    reports.replaceOne(
        { phase: "before" },
        {
            phase: "before",
            query: "name starts with A",
            createdAt: new Date(),
            explain: beforeExplain,
        },
        { upsert: true },
    );

    printjson(beforeExplain.executionStats);
} else {
    const savedReport = reports.findOne({
        phase: "before",
    });

    if (savedReport) {
        print("Using previously saved baseline.");

        printjson(savedReport.explain.executionStats);
    } else {
        print("Baseline unavailable. Index already exists.");
    }
}

// 3. Create unique index

print("\n3. Create unique index:");

const indexName = collection.createIndex({ name: 1 }, { unique: true });

print("Index: " + indexName);

printjson(collection.getIndexes());

// 4. Verify duplicate protection

print("\n4. Verify duplicate name protection:");

const existingStudent = collection.findOne({
    name: "Alice",
});

if (!existingStudent) {
    throw new Error("Expected student Alice was not found.");
}

let duplicateRejected = false;

try {
    const result = collection.insertOne({
        name: existingStudent.name,
        subject: "Chemistry",
        score: 95,
    });

    // Cleanup if duplicate insertion unexpectedly succeeds
    collection.deleteOne({
        _id: result.insertedId,
    });
} catch (error) {
    if (error.code !== 11000) {
        throw error;
    }

    duplicateRejected = true;

    print("Duplicate correctly rejected.");
    print("Error code: " + error.code);
}

if (!duplicateRejected) {
    throw new Error("Unique index failed to reject duplicate name.");
}

// 5. Search using the index

print("\n5. Students whose names start with A:");

const matchingStudents = collection.find(query).hint("name_1").toArray();

printjson(matchingStudents);

// 6. Explain after index creation

print("\n6. Query execution with name index:");

const afterExplain = collection
    .find(query)
    .hint("name_1")
    .explain("executionStats");

reports.replaceOne(
    { phase: "after" },
    {
        phase: "after",
        query: "name starts with A",
        createdAt: new Date(),
        explain: afterExplain,
    },
    { upsert: true },
);

printjson(afterExplain.executionStats);

// 7. Index summary

print("\n7. Index summary:");

const indexes = collection.getIndexes();

const uniqueIndex = indexes.find((index) => index.name === "name_1");

printjson({
    totalDocuments: collection.countDocuments(),
    totalIndexes: indexes.length,
    indexName: uniqueIndex.name,
    uniqueIndex: uniqueIndex.unique === true,
    duplicateRejected,
    matchingStudents: matchingStudents.length,
    baselineSaved:
        reports.countDocuments({
            phase: "before",
        }) === 1,
    indexedReportSaved:
        reports.countDocuments({
            phase: "after",
        }) === 1,
});

print("\n========================================");
print("Index operations completed.");
print("========================================");
