import { mkdir, readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { isDeepStrictEqual } from "node:util";
import { Pool } from "pg";
import { GOLESTAN_READING_ORDER } from "../lib/classics/golestan/sample";

async function main() {
  const apply = process.argv.includes("--apply");
  const env = parseEnv(await readFile(".env", "utf8"));
  if (!env.DATABASE_URL) throw Error("Local DATABASE_URL is missing");
  const url = new URL(env.DATABASE_URL);
  if (url.hostname !== "localhost" || url.port !== "5432" || url.pathname !== "/qafaseh") {
    throw Error("Requires local qafaseh on localhost:5432");
  }
  const pool = new Pool({ connectionString: url.toString(), connectionTimeoutMillis: 5000 });
  const client = await pool.connect();
  try {
    await client.query(apply ? "BEGIN" : "BEGIN READ ONLY");
    try {
      if (apply) await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", ["golestan-local-editorial"]);
      const edition = (await client.query(
        "SELECT id,source_revision FROM classics.work_editions WHERE work_id=$1 AND id=$2",
        ["golestan", "golestan-ganjoor-d275703c5b53"],
      )).rows[0];
      if (edition?.source_revision !== "d275703c5b535a39ccc5e62718d5b560ad3d7ad4") throw Error("Unexpected edition");
      const sections = (await client.query(
        "SELECT id,source_id,metadata FROM classics.work_sections WHERE edition_id=$1 AND work_id=$2",
        [edition.id, "golestan"],
      )).rows;
      const blocks = (await client.query(
        "SELECT section_id,source_id,block_kind,hemistich_first,hemistich_second,body FROM classics.original_text_blocks WHERE edition_id=$1 AND work_id=$2",
        [edition.id, "golestan"],
      )).rows;
      const bySource = new Map(sections.map(s => [s.source_id, s]));
      const blockMap = new Map(blocks.map(b => [b.section_id + "/" + b.source_id, b]));
      const updates = [];
      for (const story of GOLESTAN_READING_ORDER) {
        const section = bySource.get(story.source.sourceId);
        if (!section) throw Error("Missing section " + story.source.sourceId);
        for (const block of story.source.blocks) {
          const stored = blockMap.get(section.id + "/" + block.sourceId);
          if (!stored || stored.block_kind !== block.kind ||
            stored.hemistich_first !== (block.first ?? null) ||
            stored.hemistich_second !== (block.second ?? null) ||
            stored.body !== (block.body ?? null)) throw Error("Source mismatch " + block.sourceId);
        }
        if (section.metadata?.golestanEditorialDraft) {
          const old = section.metadata.golestanEditorialDraft;
          if (old.sourceId !== story.source.sourceId || old.slug !== story.slug) throw Error("Draft identity conflict");
        }
        const { source, ...editorial } = story;
        const draft = { ...editorial, sourceId: source.sourceId, status: "draft" };
        if (process.argv.includes("--verify") && !isDeepStrictEqual(section.metadata?.golestanEditorialDraft, draft)) {
          throw Error("Stored draft differs for " + story.slug);
        }
        updates.push({ id: section.id, draft });
      }
      if (apply) {
        await mkdir(".local-upload-metadata/classics-text", { recursive: true });
        await writeFile(
          ".local-upload-metadata/classics-text/golestan-metadata-before-" + Date.now() + ".json",
          JSON.stringify({ editionId: edition.id, sections: sections.map(s => ({ id: s.id, metadata: s.metadata })) }),
          { flag: "wx" },
        );
        const result = await client.query(
          `UPDATE classics.work_sections s
           SET metadata = jsonb_set(s.metadata, '{golestanEditorialDraft}', x.draft, true), updated_at=now()
           FROM jsonb_to_recordset($1::jsonb) AS x(id text, draft jsonb)
           WHERE s.id=x.id AND s.edition_id=$2 AND s.work_id=$3`,
          [JSON.stringify(updates), edition.id, "golestan"],
        );
        if (result.rowCount !== updates.length) throw Error("Unexpected update count");
      }
      await client.query("COMMIT");
      console.log(JSON.stringify({ mode: apply ? "applied" : "dry-run", sections: updates.length, verifiedBlocks: GOLESTAN_READING_ORDER.reduce((n, s) => n + s.source.blocks.length, 0) }));
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
