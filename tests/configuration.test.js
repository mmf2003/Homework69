import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));

const compose = readFileSync("compose.yaml", "utf8");

const gitignore = readFileSync(".gitignore", "utf8");

describe("Project Configuration", () => {
    it("uses the correct project name", () => {
        assert.equal(packageJson.name, "homework69");
    });

    it("uses version 1.0.0", () => {
        assert.equal(packageJson.version, "1.0.0");
    });

    it("uses ES modules", () => {
        assert.equal(packageJson.type, "module");
    });

    it("is marked as private", () => {
        assert.equal(packageJson.private, true);
    });

    it("does not require external dependencies", () => {
        assert.equal(Object.keys(packageJson.dependencies ?? {}).length, 0);
    });
});

describe("Required Project Files", () => {
    const files = [
        "compose.yaml",
        "package.json",
        ".env.example",
        ".gitignore",
        "README.md",
        "scripts/00-reset-database.js",
        "scripts/01-init-database.js",
        "scripts/02-crud-operations.js",
        "scripts/03-aggregation.js",
        "scripts/04-indexes.js",
        "scripts/05-explain.js",
        "scripts/06-benchmark.js",
        "scripts/07-database-status.js",
        "scripts/08-integration-tests.js",
        "scripts/run-all.js",
    ];

    for (const file of files) {
        it(`contains ${file}`, () => {
            assert.ok(existsSync(file));
        });
    }
});

describe("Docker Configuration", () => {
    it("uses the official MongoDB 8.0 image", () => {
        assert.match(compose, /image:\s*mongo:8\.0/);
    });

    it("uses a dedicated container name", () => {
        assert.match(compose, /container_name:\s*homework69-mongodb/);
    });

    it("uses localhost-only port binding", () => {
        assert.match(compose, /127\.0\.0\.1:/);
    });

    it("configures persistent MongoDB storage", () => {
        assert.match(compose, /mongodb_data:\/data\/db/);
    });

    it("mounts scripts as read-only", () => {
        assert.match(compose, /\.\/scripts:\/scripts:ro/);
    });

    it("configures a healthcheck", () => {
        assert.match(compose, /healthcheck:/);
    });

    it("configures MongoDB ping", () => {
        assert.match(compose, /db\.adminCommand\('ping'\)/);
    });

    it("configures automatic restart", () => {
        assert.match(compose, /restart:\s*unless-stopped/);
    });

    it("configures a dedicated network", () => {
        assert.match(compose, /homework69-network/);
    });

    it("configures log rotation", () => {
        assert.match(compose, /max-size:/);
        assert.match(compose, /max-file:/);
    });
});

describe("Git Configuration", () => {
    it("ignores environment secrets", () => {
        assert.match(gitignore, /^\.env$/m);
    });

    it("preserves the environment example", () => {
        assert.match(gitignore, /^!\.env\.example$/m);
    });

    it("ignores node_modules", () => {
        assert.match(gitignore, /node_modules\//);
    });

    it("ignores coverage reports", () => {
        assert.match(gitignore, /coverage\//);
    });
});

describe("NPM Scripts", () => {
    const scripts = [
        "docker:up",
        "docker:down",
        "docker:logs",
        "docker:status",
        "mongo:shell",
        "mongo:ping",
        "mongo:version",
        "db:reset",
        "db:init",
        "db:crud",
        "db:aggregation",
        "db:indexes",
        "db:explain",
        "db:benchmark",
        "db:status",
        "db:all",
        "db:all:benchmark",
        "test",
        "test:integration",
        "test:validation",
        "test:coverage",
    ];

    for (const script of scripts) {
        it(`provides ${script} command`, () => {
            assert.equal(typeof packageJson.scripts[script], "string");
        });
    }
});
