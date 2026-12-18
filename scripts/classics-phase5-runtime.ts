import fs from "node:fs/promises";
import { spawn, execFileSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
import { Pool } from "pg";
import jwt from "jsonwebtoken";
import { importLiterarySource } from "../lib/classics/text/importer";

async function main() {
  const env = JSON.parse(await fs.readFile(".local-upload-metadata/phase5/test-env.json", "utf8"));
  const ownerUrl = "postgresql://phase5_test@127.0.0.1:15440/phase5_runtime_test";
  const owner = new Pool({ connectionString: ownerUrl });
  const actual = (await owner.query("SELECT current_database() AS db,inet_server_port() AS port")).rows[0];
  assert.deepEqual(actual, { db: "phase5_runtime_test", port: 15440 });
  const fixture = { provider: "synthetic-security-fixture", revision: "1", workId: "phase5-fixture", editionId: "phase5-runtime-fixture", title: "QA fixture — not literary source text", sourceUrl: "https://example.invalid/qa", attribution: "Deterministic security test prose", sections: [
    { sourceId: "qa", parentId: null, path: "qa", title: "QA test section", blocks: Array.from({ length: 205 }, (_, i) => ({ sourceId: `paragraph-${i}`, kind: "paragraph", body: i === 0 ? "<script>window.phase5Injected=true</script><img src=x onerror=alert(1)> QA paragraph 0" : `QA paragraph ${i}` })) },
    { sourceId: "next", parentId: null, path: "next", title: "Next fixture section", blocks: [{ sourceId: "next-paragraph", kind: "paragraph", body: "Next QA paragraph" }] },
  ] };
  await owner.query("INSERT INTO classics.literary_works(id,world_id,slug,title,publication_status) VALUES('phase5-fixture','ferdowsi','phase5-test-fixture','QA test prose','published') ON CONFLICT(id) DO NOTHING");
  const exists = (await owner.query("SELECT 1 FROM classics.work_editions WHERE id=$1", [fixture.editionId])).rowCount;
  if (!exists) { const client = await owner.connect(); try { await client.query("BEGIN"); await importLiterarySource(client, fixture); await client.query("UPDATE classics.work_editions SET publication_status='published',verification_status='verified',is_default=true WHERE id=$1", [fixture.editionId]); await client.query("COMMIT"); } catch (e) { await client.query("ROLLBACK"); throw e; } finally { client.release(); } }
  const realEdition = (await owner.query("SELECT id,publication_status,verification_status FROM classics.work_editions WHERE source_provider='ganjoor-static' LIMIT 1")).rows[0];
  assert.equal(realEdition.publication_status, "draft"); assert.equal(realEdition.verification_status, "unverified");
  const identities = (await owner.query('SELECT id,role,session_version FROM "User" WHERE role IN (\'ADMIN\',\'USER\')')).rows;
  const admin = identities.find(u => u.role === "ADMIN"), regular = identities.find(u => u.role === "USER");
  assert.ok(admin && regular);
  const base = "http://127.0.0.1:3112";
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3112"], {
    env: { ...process.env, ...env, DATABASE_URL: "postgresql://phase5_app@127.0.0.1:15440/phase5_runtime_test", NODE_ENV: "production", CLASSICS_TEXT_PREVIEW: "true", APP_URL: base, NEXT_PUBLIC_APP_URL: base, DB_POOL_MAX: "4", DB_STATEMENT_TIMEOUT_MS: "3000" }, stdio: ["ignore", "pipe", "pipe"],
  });
  const output: string[] = []; child.stdout.on("data", c => output.push(String(c))); child.stderr.on("data", c => output.push(String(c)));
  const report: Record<string, any> = { environment: { localOnly: true, node: process.version, mode: "production", appRole: "phase5_app", httpSamplesPerRoute: 20 }, checks: {}, routes: {} };
  const request = (path: string, init?: RequestInit) => fetch(base + path, { ...init, signal: AbortSignal.timeout(15000) });
  const cookie = (user: typeof admin) => `__Host-token=${jwt.sign({ id: user.id, sessionVersion: user.session_version }, env.JWT_SECRET, { algorithm: "HS256", expiresIn: "1h" })}`;
  try {
    let ready = false; for (let n = 0; n < 60; n++) { try { if ((await request("/api/health")).status === 200) { ready = true; break; } } catch {} await new Promise(r => setTimeout(r, 500)); }
    assert.ok(ready, "Production server did not become ready");
    for (const route of ["/classics", "/classics/categories/epic-mythology", "/classics/authors/ferdowsi", "/classics/works/shahnameh", "/classics/works/phase5-test-fixture/read/qa", "/classics/works/phase5-test-fixture/read/qa?page=2", "/classics/works/phase5-test-fixture/read", "/classics/works/phase5-test-fixture/read/next", "/classics/works/phase5-test-fixture/text-search?q=QAparagraph"]) {
      const times: number[] = []; let bytes = 0;
      for (let n = 0; n < 20; n++) { const start = performance.now(); const response = await request(route); const body = await response.text(); assert.equal(response.status, 200, route); times.push(performance.now() - start); bytes = Buffer.byteLength(body); }
      const warm = times.slice(1).sort((a,b) => a-b), ordered = [...times].sort((a,b) => a-b);
      report.routes[route] = { firstObservedMs: times[0], warmMedianMs: warm[9], empiricalP95Ms: ordered[18], samples: 20, lastResponseBytes: bytes };
    }
    const headers = (await request("/classics")).headers;
    for (const key of ["content-security-policy", "strict-transport-security", "x-content-type-options", "referrer-policy", "permissions-policy", "x-frame-options"]) assert.ok(headers.get(key), key);
    report.checks.headers = Object.fromEntries(["content-security-policy", "strict-transport-security", "x-content-type-options", "referrer-policy", "permissions-policy", "x-frame-options"].map(key => [key, headers.get(key)]));
    for (const identity of [null, regular, admin]) {
      const auth: Record<string, string> = identity ? { cookie: cookie(identity) } : {};
      for (const route of [`/classics/works/shahnameh/read/shahname/aghaz/sh1?preview=${realEdition.id}`, `/classics/works/shahnameh/text-search?q=خداوند&preview=${realEdition.id}`]) {
        for (const rsc of [false, true]) {
          const response = await request(route, { headers: { ...auth, ...(rsc ? { RSC: "1", "Next-Router-Prefetch": "1" } : {}) } }); const body = await response.text();
          const notFound = response.status === 404 || (rsc && response.status === 200 && (response.headers.get("content-type") || "").includes("text/x-component"));
          (report.checks.deniedResponses ??= []).push({ role: identity?.role ?? "anonymous", rsc, status: response.status, notFound });
          assert.ok(notFound, `Unexpected denied response: ${response.status}, RSC=${rsc}`); assert.ok(!body.includes("به نام خداوندِ جان و خرد")); assert.ok(!body.includes("hemistich-pair") && !body.includes("reading-text")); assert.match(response.headers.get("cache-control") || "", /private.*no-store/);
        }
      }
      const response = await request("/api/classics/ferdowsi/lineages", { headers: auth }); assert.equal(response.status, identity === admin ? 200 : identity ? 403 : 401);
    }
    assert.equal((await request("/api/classics/ferdowsi/lineages", { method: "POST", headers: { cookie: cookie(admin), origin: "https://attacker.invalid", "Content-Type": "application/json" }, body: "{}" })).status, 403);
    const logout = await request("/api/auth/logout", { method: "POST", headers: { cookie: cookie(admin), origin: base } });
    assert.equal(logout.status, 200); for (const flag of ["HttpOnly", "Secure", "SameSite=lax"]) assert.ok((logout.headers.get("set-cookie") || "").toLowerCase().includes(flag.toLowerCase()));
    assert.equal(logout.headers.get("x-middleware-set-cookie"), null);
    for (const path of ["/.env", "/.local-upload-metadata/classics-text/source.json", "/classics/works/no-such-work/read", "/classics/works/phase5-test-fixture/read/missing"]) assert.equal((await request(path)).status, 404);
    const sitemap = await (await request("/classics/sitemap.xml")).text(); assert.ok(!sitemap.includes("/read/") && !sitemap.includes("text-search") && !sitemap.includes(realEdition.id));
    const reader = await (await request("/classics/works/phase5-test-fixture/read/qa")).text(); assert.ok(reader.includes("&lt;script&gt;window.phase5Injected"));
    const playwrightPath = "file:///C:/Users/amirhosein/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs";
    const { chromium } = await import(playwrightPath);
    const browser = await chromium.launch({ channel: "msedge", headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 1000 } });
      await page.goto(base + "/classics/works/phase5-test-fixture/read/qa", { waitUntil: "networkidle" });
      assert.equal(await page.locator(".original-block").count(), 200); assert.equal(await page.locator(".original-block script,.original-block img").count(), 0);
      assert.equal(await page.evaluate(() => (window as any).phase5Injected), undefined);
      await page.getByRole("button", { name: "گشودن فهرست مطالب" }).click();
      assert.ok(await page.getByRole("dialog").isVisible()); await page.keyboard.press("Tab"); assert.ok(await page.getByRole("dialog").evaluate((e: Element) => e.contains(document.activeElement)));
      await page.keyboard.press("Escape"); assert.equal(await page.getByRole("dialog").isVisible(), false);
      await page.getByRole("link", { name: "ادامهٔ بخش", exact: true }).click(); await page.locator(".original-block").first().waitFor();
      await page.waitForFunction(() => document.querySelectorAll(".original-block").length === 5);
      report.checks.browserStoredXss = "escaped as text"; report.checks.focusTrapAndEscape = true; report.checks.largeSectionPagination = [200, 5];
    } finally { await browser.close(); }
    for (let n = 0; n < 121; n++) { const response = await request("/classics/works/phase5-test-fixture/text-search?q=QAparagraph"); if (response.status === 429) { assert.ok(Number(response.headers.get("retry-after")) > 0); report.checks.rateLimit429 = true; break; } await response.text(); }
    assert.ok(report.checks.rateLimit429);
    const app = new Pool({ connectionString: "postgresql://phase5_app@127.0.0.1:15440/phase5_runtime_test" });
    report.checks.runtimeRole = (await app.query("SELECT rolsuper,rolcreatedb,rolcreaterole FROM pg_roles WHERE rolname=current_user")).rows[0];
    assert.equal(report.checks.runtimeRole.rolsuper, false); await app.end();
    report.checks.draftAnonymousRegularAdminRscPrefetchDenied = true; report.checks.csrfRejected = true; report.checks.secureCookies = true; report.checks.privateFilesAbsent = true; report.checks.draftSitemapAbsent = true;
    try { report.serverWorkingSetBytes = Number(execFileSync("powershell.exe", ["-NoProfile", "-Command", `(Get-Process -Id ${child.pid}).WorkingSet64`], { encoding: "utf8" }).trim()); } catch {}
    report.databaseConnections = (await owner.query("SELECT datname,count(*)::int AS connections FROM pg_stat_activity WHERE datname='phase5_runtime_test' GROUP BY datname")).rows;
  } finally {
    child.kill(); await owner.end(); await fs.writeFile(".local-upload-metadata/phase5/runtime-production.json", JSON.stringify(report, null, 2)); await fs.writeFile(".local-upload-metadata/phase5/runtime-production-server.log", output.join(""));
  }
  console.log(JSON.stringify(report, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
