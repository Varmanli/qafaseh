import { readMigrationFiles } from "drizzle-orm/migrator";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

const root = new URL(process.env.CLASSICS_RELEASE_TEST_ADMIN_URL);
if (root.hostname !== "127.0.0.1" || root.port !== "15439" || root.pathname !== "/postgres") {
  throw new Error("Expected the isolated classics PostgreSQL admin database");
}
const name = process.argv[2];
const mode = process.argv[3];
if (!/^classics_release_[a-z0-9_]+$/.test(name) || !["fresh", "upgrade"].includes(mode)) {
  throw new Error("Usage: <new classics_release_* database name> fresh|upgrade");
}
const admin = new pg.Client({ connectionString: root.toString() });
await admin.connect();
try {
  await admin.query(`CREATE DATABASE "${name}" TEMPLATE template0`);
} finally {
  await admin.end();
}
root.pathname = "/" + name;
const client = new pg.Client({ connectionString: root.toString() });
await client.connect();
try {
  const db = drizzle(client);
  const journal = readMigrationFiles({ migrationsFolder: "drizzle" });
  // The classics schema starts at 0080. Stand in for its two public FK targets.
  await client.query('CREATE TABLE public."ReferenceItem" (id varchar PRIMARY KEY); CREATE TABLE public."CatalogBook" (id varchar PRIMARY KEY)');
  const migrations = journal.slice(80);
  if (mode === "upgrade") {
    await db.dialect.migrate(migrations.slice(0, 1), db.session, {});
    await client.query("INSERT INTO classics.characters(id,slug,name) VALUES ('release-check','release-check','fixture')");
    await client.query("INSERT INTO classics.stories(id,slug,title) VALUES ('release-check','release-check','fixture')");
    await client.query("INSERT INTO classics.story_sections(id,story_id,title,image) VALUES ('release-check','release-check','fixture','/fixture.webp')");
  }
  await db.dialect.migrate(migrations, db.session, {});
  await db.dialect.migrate(migrations, db.session, {});
  const { rows: [check] } = await client.query(`SELECT
    (SELECT count(*)::int FROM drizzle.__drizzle_migrations) AS ledger,
    (SELECT count(*)::int FROM information_schema.columns WHERE table_schema='classics' AND table_name='story_sections'
      AND column_name IN ('image_caption','image_title','reading_images')) AS image_columns,
    (SELECT count(*)::int FROM classics.characters WHERE id='release-check' AND work_id='shahnameh') AS preserved_character,
    (SELECT count(*)::int FROM classics.story_sections WHERE id='release-check' AND image='/fixture.webp') AS preserved_image`);
  if (check.ledger !== migrations.length || check.image_columns !== 3 ||
      (mode === "upgrade" && (check.preserved_character !== 1 || check.preserved_image !== 1))) {
    throw new Error(JSON.stringify(check));
  }
  console.log(JSON.stringify({ name, mode, ...check }));
} finally {
  await client.end();
}
