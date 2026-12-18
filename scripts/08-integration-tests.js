const database = db.getSiblingDB("studentDB_test");

const collection = database.getCollection("assignments");

let passed = 0;
let failed = 0;

const students = [
    { name: "Alice", subject: "Mathematics", score: 92 },
    { name: "Andrew", subject: "Mathematics", score: 82 },
    { name: "Bob", subject: "Physics", score: 78 },
    { name: "Charlie", subject: "Physics", score: 88 },
    { name: "David", subject: "History", score: 65 },
];

function expect(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}

function test(name, callback) {
    try {
        callback();

        passed++;

        print(`[PASS] ${name}`);
    } catch (error) {
        failed++;

        print(`[FAIL] ${name}`);
        print(`       ${error.message}`);
    }
}

function resetCollection() {
    collection.drop();

    database.createCollection("assignments");

    collection.insertMany(students);
}

print("========================================");
print("Homework69 - MongoDB Integration Tests");
print("========================================");

try {
    resetCollection();

    // DATABASE INITIALIZATION

    print("\nDATABASE INITIALIZATION");

    test("Correct test database is selected", () => {
        expect(
            database.getName() === "studentDB_test",
            "Incorrect database name",
        );
    });

    test("Assignments collection exists", () => {
        expect(
            database.getCollectionNames().includes("assignments"),
            "Collection does not exist",
        );
    });

    test("Five documents are inserted", () => {
        expect(collection.countDocuments() === 5, "Expected five documents");
    });

    test("All documents contain required fields", () => {
        const documents = collection.find().toArray();

        expect(
            documents.every(
                (document) =>
                    typeof document.name === "string" &&
                    typeof document.subject === "string" &&
                    typeof document.score === "number",
            ),
            "Invalid document structure",
        );
    });

    test("Every document has an ObjectId", () => {
        const documents = collection.find().toArray();

        expect(
            documents.every((document) => document._id != null),
            "Missing document identifier",
        );
    });

    test("Three subjects exist initially", () => {
        expect(
            collection.distinct("subject").length === 3,
            "Expected three subjects",
        );
    });

    // READ OPERATIONS

    print("\nREAD OPERATIONS");

    test("Find students with score greater than 80", () => {
        expect(
            collection.countDocuments({
                score: { $gt: 80 },
            }) === 3,
            "Expected three matching students",
        );
    });

    test("Find students with score below 85", () => {
        expect(
            collection.countDocuments({
                score: { $lt: 85 },
            }) === 3,
            "Expected three matching students",
        );
    });

    test("Find Alice by name", () => {
        const student = collection.findOne({
            name: "Alice",
        });

        expect(student?.score === 92, "Incorrect student score");
    });

    test("Unknown student returns null", () => {
        expect(
            collection.findOne({
                name: "Unknown",
            }) === null,
            "Expected null",
        );
    });

    test("Sort students by descending score", () => {
        const documents = collection.find().sort({ score: -1 }).toArray();

        expect(documents[0].name === "Alice", "Incorrect sorting result");
    });

    test("Find student with minimum score", () => {
        const documents = collection
            .find()
            .sort({ score: 1 })
            .limit(1)
            .toArray();

        expect(
            documents[0].name === "David",
            "Incorrect minimum score student",
        );
    });

    // UPDATE OPERATIONS

    print("\nUPDATE OPERATIONS");

    test("Increase Andrew's score by five", () => {
        const result = collection.updateOne(
            {
                name: "Andrew",
                score: { $lt: 85 },
            },
            {
                $inc: { score: 5 },
            },
        );

        expect(result.modifiedCount === 1, "Expected one modified document");
    });

    test("Andrew's updated score equals 87", () => {
        expect(
            collection.findOne({
                name: "Andrew",
            }).score === 87,
            "Expected score of 87",
        );
    });

    test("Repeated update is prevented", () => {
        const result = collection.updateOne(
            {
                name: "Andrew",
                score: { $lt: 85 },
            },
            {
                $inc: { score: 5 },
            },
        );

        expect(result.modifiedCount === 0, "Student was updated again");
    });

    test("Update preserves document count", () => {
        expect(collection.countDocuments() === 5, "Document count changed");
    });

    // DELETE OPERATIONS

    print("\nDELETE OPERATIONS");

    test("Delete student with lowest score", () => {
        const deleted = collection.findOneAndDelete(
            {},
            {
                sort: {
                    score: 1,
                    name: 1,
                },
            },
        );

        expect(deleted?.name === "David", "Incorrect student deleted");
    });

    test("David no longer exists", () => {
        expect(
            collection.findOne({
                name: "David",
            }) === null,
            "Deleted student still exists",
        );
    });

    test("Four documents remain", () => {
        expect(
            collection.countDocuments() === 4,
            "Expected four remaining documents",
        );
    });

    test("Deleting unknown student changes nothing", () => {
        const result = collection.deleteOne({
            name: "Unknown",
        });

        expect(result.deletedCount === 0, "Unexpected document deletion");
    });

    // PROJECTION

    print("\nPROJECTION");

    test("Projection returns four students", () => {
        const documents = collection
            .find({}, { _id: 0, name: 1, score: 1 })
            .toArray();

        expect(documents.length === 4, "Incorrect projection result count");
    });

    test("Projection includes only name and score", () => {
        const documents = collection
            .find({}, { _id: 0, name: 1, score: 1 })
            .toArray();

        expect(
            documents.every(
                (document) =>
                    Object.keys(document).length === 2 &&
                    "name" in document &&
                    "score" in document,
            ),
            "Unexpected projection fields",
        );
    });

    test("Projection excludes ObjectId", () => {
        const documents = collection
            .find({}, { _id: 0, name: 1, score: 1 })
            .toArray();

        expect(
            documents.every((document) => !("_id" in document)),
            "ObjectId was not excluded",
        );
    });

    // AGGREGATION

    print("\nAGGREGATION");

    const averagePipeline = [
        {
            $group: {
                _id: "$subject",
                averageScore: { $avg: "$score" },
            },
        },
    ];

    test("Aggregation returns two subjects", () => {
        const result = collection.aggregate(averagePipeline).toArray();

        expect(result.length === 2, "Expected two subjects");
    });

    test("Mathematics average equals 89.5", () => {
        const result = collection.aggregate(averagePipeline).toArray();

        expect(
            result.find((item) => item._id === "Mathematics")?.averageScore ===
                89.5,
            "Incorrect Mathematics average",
        );
    });

    test("Physics average equals 83", () => {
        const result = collection.aggregate(averagePipeline).toArray();

        expect(
            result.find((item) => item._id === "Physics")?.averageScore === 83,
            "Incorrect Physics average",
        );
    });

    test("Two subjects have average above 75", () => {
        const result = collection
            .aggregate([
                ...averagePipeline,
                {
                    $match: {
                        averageScore: { $gt: 75 },
                    },
                },
            ])
            .toArray();

        expect(result.length === 2, "Incorrect filtered result count");
    });

    test("Only Mathematics has average above 85", () => {
        const result = collection
            .aggregate([
                ...averagePipeline,
                {
                    $match: {
                        averageScore: { $gt: 85 },
                    },
                },
            ])
            .toArray();

        expect(
            result.length === 1 && result[0]._id === "Mathematics",
            "Incorrect filtered subject",
        );
    });

    test("Overall average equals 86.25", () => {
        const result = collection
            .aggregate([
                {
                    $group: {
                        _id: null,
                        averageScore: { $avg: "$score" },
                    },
                },
            ])
            .toArray();

        expect(result[0].averageScore === 86.25, "Incorrect overall average");
    });

    test("Total score equals 345", () => {
        const result = collection
            .aggregate([
                {
                    $group: {
                        _id: null,
                        totalScore: { $sum: "$score" },
                    },
                },
            ])
            .toArray();

        expect(result[0].totalScore === 345, "Incorrect total score");
    });

    // EXPLAIN BEFORE INDEX

    print("\nQUERY EXECUTION BEFORE INDEX");

    const before = collection
        .find({
            name: /^A/,
        })
        .explain("executionStats");

    test("Unindexed query examines four documents", () => {
        expect(
            before.executionStats.totalDocsExamined === 4,
            "Incorrect number of examined documents",
        );
    });

    test("Unindexed query examines zero index keys", () => {
        expect(
            before.executionStats.totalKeysExamined === 0,
            "Unexpected index usage",
        );
    });

    test("Unindexed query returns two students", () => {
        expect(before.executionStats.nReturned === 2, "Incorrect result count");
    });

    // INDEXES

    print("\nINDEXES AND UNIQUENESS");

    test("Create unique name index", () => {
        const indexName = collection.createIndex({ name: 1 }, { unique: true });

        expect(indexName === "name_1", "Incorrect index name");
    });

    test("Two indexes exist", () => {
        expect(collection.getIndexes().length === 2, "Incorrect index count");
    });

    test("Name index is unique", () => {
        const index = collection
            .getIndexes()
            .find((item) => item.name === "name_1");

        expect(index?.unique === true, "Index is not unique");
    });

    test("Duplicate name is rejected with code 11000", () => {
        let rejected = false;

        try {
            const result = collection.insertOne({
                name: "Alice",
                subject: "Chemistry",
                score: 95,
            });

            collection.deleteOne({
                _id: result.insertedId,
            });
        } catch (error) {
            rejected = error.code === 11000;
        }

        expect(rejected, "Duplicate name was not rejected");
    });

    test("Duplicate rejection preserves document count", () => {
        expect(collection.countDocuments() === 4, "Unexpected document count");
    });

    test("Prefix search returns Alice and Andrew", () => {
        const names = collection
            .find({ name: /^A/ })
            .hint("name_1")
            .toArray()
            .map((document) => document.name)
            .sort();

        expect(
            JSON.stringify(names) === JSON.stringify(["Alice", "Andrew"]),
            "Incorrect prefix search results",
        );
    });

    // EXPLAIN AFTER INDEX

    print("\nQUERY EXECUTION AFTER INDEX");

    const after = collection
        .find({ name: /^A/ })
        .hint("name_1")
        .explain("executionStats");

    test("Indexed query returns two students", () => {
        expect(after.executionStats.nReturned === 2, "Incorrect result count");
    });

    test("Indexed query examines fewer documents", () => {
        expect(
            after.executionStats.totalDocsExamined <
                before.executionStats.totalDocsExamined,
            "Index did not reduce document scanning",
        );
    });

    test("Indexed query examines index keys", () => {
        expect(
            after.executionStats.totalKeysExamined > 0,
            "Index keys were not examined",
        );
    });

    test("Before and after result counts match", () => {
        expect(
            before.executionStats.nReturned === after.executionStats.nReturned,
            "Query result counts differ",
        );
    });

    // COVERED QUERY

    print("\nCOVERED QUERY");

    const covered = collection
        .find({ name: /^A/ }, { _id: 0, name: 1 })
        .hint("name_1")
        .explain("executionStats");

    test("Covered query returns two students", () => {
        expect(
            covered.executionStats.nReturned === 2,
            "Incorrect result count",
        );
    });

    test("Covered query examines zero documents", () => {
        expect(
            covered.executionStats.totalDocsExamined === 0,
            "Query is not covered by index",
        );
    });

    test("Covered query examines index keys", () => {
        expect(
            covered.executionStats.totalKeysExamined > 0,
            "Expected index key scanning",
        );
    });
} finally {
    collection.drop();

    print("\nTest collection removed.");
}

print("\n========================================");
print("INTEGRATION TEST SUMMARY");
print("========================================");

print(`Total tests: ${passed + failed}`);
print(`Passed: ${passed}`);
print(`Failed: ${failed}`);

print("========================================");

if (failed > 0) {
    quit(1);
}

print("All integration tests passed.");

quit(0);
