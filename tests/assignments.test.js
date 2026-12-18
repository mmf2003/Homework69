import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

function mongo(expression) {
    const output = execFileSync(
        "docker",
        [
            "compose",
            "exec",
            "-T",
            "mongodb",
            "mongosh",
            "studentDB",
            "--quiet",
            "--eval",
            `print(JSON.stringify(${expression}))`,
        ],
        {
            encoding: "utf8",
            timeout: 30000,
        },
    );

    return JSON.parse(output.trim());
}

describe("Database Validation", () => {
    it("uses studentDB database", () => {
        assert.equal(mongo("db.getName()"), "studentDB");
    });

    it("contains assignments collection", () => {
        assert.ok(mongo("db.getCollectionNames()").includes("assignments"));
    });

    it("contains four students after CRUD", () => {
        assert.equal(mongo("db.assignments.countDocuments()"), 4);
    });

    it("contains unique student names", () => {
        assert.equal(mongo('db.assignments.distinct("name").length'), 4);
    });
});

describe("CRUD Results", () => {
    it("Alice has 92 points", () => {
        assert.equal(mongo('db.assignments.findOne({name:"Alice"}).score'), 92);
    });

    it("Andrew has 87 points", () => {
        assert.equal(
            mongo('db.assignments.findOne({name:"Andrew"}).score'),
            87,
        );
    });

    it("Bob has 78 points", () => {
        assert.equal(mongo('db.assignments.findOne({name:"Bob"}).score'), 78);
    });

    it("Charlie has 88 points", () => {
        assert.equal(
            mongo('db.assignments.findOne({name:"Charlie"}).score'),
            88,
        );
    });

    it("David has been deleted", () => {
        assert.equal(mongo('db.assignments.findOne({name:"David"})'), null);
    });

    it("three students have scores above 80", () => {
        assert.equal(
            mongo("db.assignments.countDocuments({score:{$gt:80}})"),
            3,
        );
    });

    it("one student has a score below 85", () => {
        assert.equal(
            mongo("db.assignments.countDocuments({score:{$lt:85}})"),
            1,
        );
    });
});

describe("Projection Results", () => {
    it("returns only names and scores", () => {
        const documents = mongo(
            "db.assignments.find({}, {_id:0,name:1,score:1}).toArray()",
        );

        for (const document of documents) {
            assert.deepEqual(Object.keys(document).sort(), ["name", "score"]);
        }
    });
});

describe("Aggregation Results", () => {
    const pipeline = `[
        {
            $group: {
                _id: "$subject",
                averageScore: { $avg: "$score" }
            }
        },
        {
            $sort: { averageScore: -1 }
        }
    ]`;

    it("returns two subjects", () => {
        const results = mongo(
            `db.assignments.aggregate(${pipeline}).toArray()`,
        );

        assert.equal(results.length, 2);
    });

    it("calculates correct subject averages", () => {
        const results = mongo(
            `db.assignments.aggregate(${pipeline}).toArray()`,
        );

        assert.deepEqual(results, [
            {
                _id: "Mathematics",
                averageScore: 89.5,
            },
            {
                _id: "Physics",
                averageScore: 83,
            },
        ]);
    });

    it("calculates correct overall average", () => {
        const result = mongo(`
            db.assignments.aggregate([
                {
                    $group: {
                        _id: null,
                        average: { $avg: "$score" }
                    }
                }
            ]).toArray()
        `);

        assert.equal(result[0].average, 86.25);
    });

    it("calculates total score correctly", () => {
        const result = mongo(`
            db.assignments.aggregate([
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$score" }
                    }
                }
            ]).toArray()
        `);

        assert.equal(result[0].total, 345);
    });
});

describe("Index Validation", () => {
    it("contains two indexes", () => {
        assert.equal(mongo("db.assignments.getIndexes().length"), 2);
    });

    it("contains a unique name index", () => {
        const indexes = mongo("db.assignments.getIndexes()");

        const index = indexes.find((item) => item.name === "name_1");

        assert.ok(index);
        assert.equal(index.unique, true);
        assert.deepEqual(index.key, { name: 1 });
    });

    it("finds names starting with A", () => {
        const documents = mongo(`
            db.assignments.find(
                {name:/^A/},
                {_id:0,name:1}
            ).hint("name_1").sort({name:1}).toArray()
        `);

        assert.deepEqual(documents, [{ name: "Alice" }, { name: "Andrew" }]);
    });
});

describe("Explain Reports", () => {
    it("contains three explain reports", () => {
        assert.equal(mongo("db.query_explain_results.countDocuments()"), 3);
    });

    it("baseline examines four documents", () => {
        const report = mongo(`
            db.query_explain_results.findOne(
                {phase:"before"}
            ).explain.executionStats
        `);

        assert.equal(report.totalDocsExamined, 4);
        assert.equal(report.totalKeysExamined, 0);
    });

    it("indexed query examines two documents", () => {
        const report = mongo(`
            db.query_explain_results.findOne(
                {phase:"after"}
            ).explain.executionStats
        `);

        assert.equal(report.totalDocsExamined, 2);
        assert.equal(report.nReturned, 2);
        assert.ok(report.totalKeysExamined > 0);
    });

    it("covered query examines zero documents", () => {
        const report = mongo(`
            db.query_explain_results.findOne(
                {phase:"covered"}
            ).explain.executionStats
        `);

        assert.equal(report.totalDocsExamined, 0);
        assert.equal(report.nReturned, 2);
    });
});

describe("Benchmark Validation", () => {
    it("contains 100000 benchmark documents", () => {
        assert.equal(
            mongo("db.benchmark_assignments.countDocuments()"),
            100000,
        );
    });

    it("contains 1000 matching benchmark documents", () => {
        assert.equal(
            mongo("db.benchmark_assignments.countDocuments({name:/^A/})"),
            1000,
        );
    });

    it("contains saved benchmark reports", () => {
        assert.ok(mongo("db.benchmark_results.countDocuments()") > 0);
    });

    it("benchmark results match", () => {
        const reports = mongo(`
            db.benchmark_results.find(
                {},
                {_id:0,summary:1}
            ).sort({createdAt:-1}).limit(1).toArray()
        `);

        assert.equal(reports[0].summary.resultsMatch, true);
    });

    it("index reduces document scanning by 99 percent", () => {
        const reports = mongo(`
            db.benchmark_results.find(
                {},
                {_id:0,summary:1}
            ).sort({createdAt:-1}).limit(1).toArray()
        `);

        assert.equal(reports[0].summary.documentsReductionPercent, 99);
    });

    it("benchmark covered query examines zero documents", () => {
        const reports = mongo(`
            db.benchmark_results.find(
                {},
                {_id:0,summary:1}
            ).sort({createdAt:-1}).limit(1).toArray()
        `);

        assert.equal(reports[0].summary.covered.documentsExamined, 0);
    });
});
