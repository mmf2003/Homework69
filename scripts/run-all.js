import { spawnSync } from "node:child_process";
import { performance } from "node:perf_hooks";

const includeBenchmark = process.argv.includes("--benchmark");

const startedAt = performance.now();

const results = [];

const steps = [
    {
        name: "Database Reset",
        file: "00-reset-database.js",
    },
    {
        name: "Database Initialization",
        file: "01-init-database.js",
    },
    {
        name: "CRUD Operations",
        file: "02-crud-operations.js",
    },
    {
        name: "Aggregation Pipeline",
        file: "03-aggregation.js",
    },
    {
        name: "Indexes and Uniqueness",
        file: "04-indexes.js",
    },
    {
        name: "Query Execution Analysis",
        file: "05-explain.js",
    },
];

if (includeBenchmark) {
    steps.push({
        name: "Performance Benchmark",
        file: "06-benchmark.js",
    });
}

steps.push({
    name: "Database Status",
    file: "07-database-status.js",
});

function printHeader() {
    console.log("========================================");
    console.log("Homework69 - Automated MongoDB Workflow");
    console.log("========================================");

    console.log(`Benchmark: ${includeBenchmark ? "Enabled" : "Disabled"}`);

    console.log(`Total steps: ${steps.length}`);
}

function runDocker(args) {
    return spawnSync("docker", args, {
        stdio: "inherit",
        shell: false,
    });
}

function checkMongoDB() {
    console.log("\nChecking MongoDB connection...");

    const result = runDocker([
        "compose",
        "exec",
        "-T",
        "mongodb",
        "mongosh",
        "--quiet",
        "--eval",
        "db.adminCommand('ping')",
    ]);

    if (result.error) {
        throw result.error;
    }

    if (result.status !== 0) {
        throw new Error("MongoDB is unavailable. Run npm run docker:up first.");
    }

    console.log("MongoDB connection successful.");
}

function runStep(step, index) {
    console.log("\n========================================");

    console.log(`STEP ${index + 1}/${steps.length}: ${step.name}`);

    console.log("========================================");

    const stepStartedAt = performance.now();

    const result = runDocker([
        "compose",
        "exec",
        "-T",
        "mongodb",
        "mongosh",
        "--quiet",
        "--file",
        `/scripts/${step.file}`,
    ]);

    const durationMs = Math.round(performance.now() - stepStartedAt);

    const success = !result.error && result.status === 0;

    results.push({
        step: index + 1,
        name: step.name,
        status: success ? "PASSED" : "FAILED",
        durationMs,
    });

    if (result.error) {
        throw result.error;
    }

    if (!success) {
        throw new Error(
            `Step failed: ${step.name}. Exit code: ${result.status}`,
        );
    }

    console.log(`\nCompleted in ${durationMs} ms`);
}

function printSummary() {
    const durationMs = Math.round(performance.now() - startedAt);

    const passed = results.filter(
        (result) => result.status === "PASSED",
    ).length;

    const failed = results.filter(
        (result) => result.status === "FAILED",
    ).length;

    console.log("\n========================================");
    console.log("EXECUTION SUMMARY");
    console.log("========================================");

    console.table(results);

    console.log(`Total steps: ${steps.length}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Not executed: ${steps.length - results.length}`);
    console.log(`Total duration: ${durationMs} ms`);

    console.log("========================================");
}

function main() {
    printHeader();

    try {
        checkMongoDB();

        for (const [index, step] of steps.entries()) {
            runStep(step, index);
        }

        printSummary();

        console.log("\nAll operations completed successfully.");
    } catch (error) {
        printSummary();

        console.error("\nWorkflow failed:");
        console.error(error.message);

        process.exitCode = 1;
    }
}

main();
