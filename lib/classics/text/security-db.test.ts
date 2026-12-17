import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

test("literary database enforces ownership, cycles, visibility and literal searches", { skip: !process.env.CLASSICS_TEST_DATABASE_URL }, async () => {
  const target = new URL(process.env.CLASSICS_TEST_DATABASE_URL!);
  assert.equal(target.hostname, "127.0.0.1"); assert.equal(target.port, "15440");
  assert.equal(target.pathname, "/phase5_regression_test");
  process.env.DATABASE_URL = target.toString();
  const { pool } = await import("@/db");
  const { importLiterarySource, verifyLiterarySource } = await import("./importer");
  const store = await import("./store");
  const editionId = `phase5-${randomUUID()}`;
  const source = { provider: "fixture", revision: "1", workId: "shahnameh", editionId, title: "Security fixture", sourceUrl: "https://example.org", attribution: "Test prose only", sections: [
    { sourceId: "root", parentId: null, path: "security-root", title: "Root", blocks: [{ sourceId: "one", kind: "paragraph", body: "کتاب یک <script>alert(1)</script>" }] },
    { sourceId: "child", parentId: "root", path: "security-root/child", title: "Child", blocks: [] },
  ] };
  const client = await pool.connect();
  const original = (await client.query("SELECT publication_status FROM classics.literary_works WHERE id='shahnameh'")).rows[0].publication_status;
  try {
    await client.query("BEGIN"); await importLiterarySource(client, source); await client.query("COMMIT");
    const edition = (await client.query("SELECT * FROM classics.work_editions WHERE id=$1", [editionId])).rows[0];
    assert.deepEqual(await store.editionSections(edition), []);
    assert.deepEqual(await store.searchOriginal(edition, "کتاب", 1), []);
    await client.query("UPDATE classics.literary_works SET publication_status='published' WHERE id='shahnameh'");
    await client.query("UPDATE classics.work_editions SET publication_status='published' WHERE id=$1", [editionId]);
    assert.deepEqual(await store.editionSections(edition), []);
    await client.query("UPDATE classics.work_editions SET verification_status='verified' WHERE id=$1", [editionId]);
    const sections = await store.editionSections(edition); assert.equal(sections.length, 2);
    assert.equal((await store.sectionBlocks(edition, sections[0], 1)).length, 1);
    assert.equal((await store.searchOriginal(edition, "كِتاب ي‌ك", 1)).length, 1);
    assert.equal((await store.searchOriginal(edition, "%__", 1)).length, 0);
    assert.equal(await store.publicEdition("' OR 1=1 --"), null);
    assert.equal(await store.publicEdition("x".repeat(161)), null);
    await client.query("UPDATE classics.work_editions SET publication_status='draft' WHERE id=$1", [editionId]);
    assert.deepEqual(await store.sectionBlocks(edition, sections[0], 1), []);
    await verifyLiterarySource(client, source);
    await client.query("BEGIN");
    await client.query("INSERT INTO classics.literary_works(id,world_id,title) VALUES($1,'ferdowsi','Other test work')", [editionId + "-other"]);
    await client.query("SAVEPOINT ownership");
    await assert.rejects(client.query("UPDATE classics.work_sections SET work_id=$2 WHERE id=$1", [sections[0].id, editionId + "-other"]), e => (e as {code:string}).code === "23503");
    await client.query("ROLLBACK TO SAVEPOINT ownership");
    await client.query("SAVEPOINT cycle");
    await client.query("UPDATE classics.work_sections SET parent_id=$2 WHERE id=$1", [sections[0].id, sections[1].id]);
    await assert.rejects(client.query("SET CONSTRAINTS ALL IMMEDIATE"), e => (e as {code:string}).code === "23514");
    await client.query("ROLLBACK TO SAVEPOINT cycle");
    await client.query("SAVEPOINT parent");
    const other = (await client.query("SELECT id FROM classics.work_sections WHERE edition_id<>$1 LIMIT 1", [editionId])).rows[0];
    await client.query("UPDATE classics.work_sections SET parent_id=$2 WHERE id=$1", [sections[1].id, other.id]);
    await assert.rejects(client.query("SET CONSTRAINTS ALL IMMEDIATE"), e => (e as {code:string}).code === "23503");
    await client.query("ROLLBACK");
  } finally {
    await client.query("ROLLBACK");
    await client.query("DELETE FROM classics.work_editions WHERE id=$1", [editionId]);
    await client.query("UPDATE classics.literary_works SET publication_status=$1 WHERE id='shahnameh'", [original]);
    client.release(); await pool.end();
  }
});
