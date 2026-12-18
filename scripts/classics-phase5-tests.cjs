const fs = require("node:fs");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const env = JSON.parse(fs.readFileSync(".local-upload-metadata/phase5/test-env.json"));
env.EMAIL_DEV_MODE = ""; env.SMS_DEV_MODE = "";
env.CLASSICS_TEST_DATABASE_URL = env.DATABASE_URL;
for (const key of ["DATABASE_URL", "SECURITY_TEST_DATABASE_URL", "PERFORMANCE_TEST_DATABASE_URL", "MAGAZINE_TEST_DATABASE_URL", "CLASSICS_TEST_DATABASE_URL"]) {
  const url = new URL(env[key]);
  assert.equal(url.hostname, "127.0.0.1"); assert.equal(url.port, "15440");
  assert.ok(["phase5_regression_test", "ghafaseh_security_test", "phase5_perf_audit", "phase5_magazine_test", "phase5_import_test"].includes(url.pathname.slice(1)));
}
const child = spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "--test", "--test-concurrency=1", "lib/**/*.test.ts"], { env: { ...process.env, ...env }, stdio: "inherit" });
child.on("exit", code => { process.exitCode = code ?? 1; });
