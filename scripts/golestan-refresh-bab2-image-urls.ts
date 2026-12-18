import { copyFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { GOLESTAN_READING_ORDER } from "../lib/classics/golestan/sample";

async function main() {
  const env = parseEnv(await readFile(".env", "utf8"));
  if (!env.DATABASE_URL) throw Error("Missing local database URL");
  const url = new URL(env.DATABASE_URL);
  if (url.hostname !== "localhost" || url.port !== "5432" || url.pathname !== "/qafaseh") throw Error("Local database required");
  const stories = GOLESTAN_READING_ORDER.filter(story =>
    (story.number >= 60 && story.number <= 79) || (story.number >= 131 && story.number <= 145));
  for (const story of stories) {
    const sourcePath = "public" + story.image.replace("-v2.webp", ".webp");
    const destinationPath = "public" + story.image;
    await copyFile(sourcePath, destinationPath);
  }
  const pool = new Pool({ connectionString: url.toString() });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const story of stories) {
      const result = await client.query(
        `UPDATE classics.work_sections
         SET metadata=jsonb_set(metadata,'{golestanEditorialDraft,image}',to_jsonb($1::text),false),updated_at=now()
         WHERE work_id=$2 AND edition_id=$3 AND source_id=$4
           AND metadata->'golestanEditorialDraft'->>'slug'=$5
         RETURNING id`,
        [story.image, "golestan", "golestan-ganjoor-d275703c5b53", story.source.sourceId, story.slug],
      );
      if (result.rowCount !== 1) throw Error("Could not update image URL for " + story.slug);
    }
    await client.query("COMMIT");
    console.log(JSON.stringify({ updated: stories.length }));
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
