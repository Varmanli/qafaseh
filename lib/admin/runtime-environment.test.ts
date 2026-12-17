import test from "node:test";
import assert from "node:assert/strict";
import { validateRuntimeEnvironment, assertSecureNodeVersion } from "../../scripts/validate-runtime-env.mjs";
const valid = { DATABASE_URL: "postgresql://app@localhost:5432/app", JWT_SECRET: "isolated-test-secret-with-at-least-32-characters", APP_URL: "https://example.test" };
test("production environment validates credentials without exposing their values", () => {
  assert.equal(validateRuntimeEnvironment(valid), true);
  assert.throws(() => validateRuntimeEnvironment({ ...valid, JWT_SECRET: "short" }));
  assert.throws(() => validateRuntimeEnvironment({ ...valid, APP_URL: "http://example.test" }));
  assert.throws(() => validateRuntimeEnvironment({ ...valid, MIGRATION_DATABASE_URL: "postgresql://owner@localhost:5432/other" }));
  assert.equal(validateRuntimeEnvironment({ ...valid, MIGRATION_DATABASE_URL: "postgresql://owner@localhost:5432/app" }), true);
});

test("the verified Node security floor rejects older runtimes", () => {
  assert.equal(assertSecureNodeVersion("22.23.5"), true);
  assert.equal(assertSecureNodeVersion("22.24.0"), true);
  assert.throws(() => assertSecureNodeVersion("22.20.0"));
  assert.throws(() => assertSecureNodeVersion("22.23.4"));
});
