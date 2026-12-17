import { pathToFileURL } from "node:url";
/** @param {Record<string, string | undefined>} env */
export function validateRuntimeEnvironment(env = process.env) {
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const runtime = new URL(env.DATABASE_URL);
  if (!["postgres:", "postgresql:"].includes(runtime.protocol)) throw new Error("DATABASE_URL must use PostgreSQL");
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32 || env.JWT_SECRET === "change-me-to-a-long-random-secret-value") throw new Error("A strong JWT_SECRET is required");
  const app = new URL(env.APP_URL || env.NEXT_PUBLIC_APP_URL || env.NEXT_PUBLIC_BASE_URL || "");
  if (app.protocol !== "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(app.hostname)) throw new Error("The production app origin must use HTTPS");
  if (env.MIGRATION_DATABASE_URL) {
    const migration = new URL(env.MIGRATION_DATABASE_URL);
    if (migration.hostname !== runtime.hostname || (migration.port || "5432") !== (runtime.port || "5432") || migration.pathname !== runtime.pathname) throw new Error("Migration and runtime database targets must match");
  }
  return true;
}
export function assertSecureNodeVersion(version = process.versions.node) {
  const [major, minor, patch] = version.split(".").map(Number);
  if (major !== 22 || minor < 23 || (minor === 23 && patch < 5)) throw new Error("Use the verified Node.js 22.23.5 security release or a newer 22.x patch");
  return true;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { assertSecureNodeVersion(); validateRuntimeEnvironment(); console.log("Runtime environment validated"); }
  catch { console.error("Runtime environment invalid: check Node.js version, database target, JWT secret, app origin and migration target"); process.exitCode = 1; }
}
