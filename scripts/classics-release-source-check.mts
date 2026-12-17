import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { verifyLiterarySource } from "../lib/classics/text/importer";
const files = process.argv.slice(2);
if (!files.length || !process.env.DATABASE_URL) throw new Error("Provide DATABASE_URL and at least one pinned source JSON");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  for (const file of files) {
    const source = JSON.parse(await readFile(file, "utf8"));
    const report = await verifyLiterarySource(client, source);
    console.log(JSON.stringify({ work: source.workId, ...report }));
  }
} finally {
  await client.query("ROLLBACK");
  client.release();
  await pool.end();
}
