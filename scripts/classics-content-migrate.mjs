#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import pg from "pg";

const scopes = {
  literary_worlds: "id IN (SELECT world_id FROM classics.literary_works WHERE id=$1)",
  literary_works: "id=$1",
  work_editions: "work_id=$1",
  work_sections: "work_id=$1",
  original_text_blocks: "work_id=$1",
  text_block_annotations: "text_block_id IN (SELECT id FROM classics.original_text_blocks WHERE work_id=$1)",
  lineages: "id IN (SELECT lineage_id FROM classics.characters WHERE work_id=$1)",
  characters: "work_id=$1",
  stories: "work_id=$1",
  story_sections: "story_id IN (SELECT id FROM classics.stories WHERE work_id=$1)",
  story_scenes: "story_id IN (SELECT id FROM classics.stories WHERE work_id=$1)",
  verses: "story_id IN (SELECT id FROM classics.stories WHERE work_id=$1)",
  story_characters: "story_id IN (SELECT id FROM classics.stories WHERE work_id=$1)",
  character_relations: "source_character_id IN (SELECT id FROM classics.characters WHERE work_id=$1)",
  relationships: "source_character_id IN (SELECT id FROM classics.characters WHERE work_id=$1)",
};
const tables = Object.keys(scopes);
const shared = new Set(["literary_worlds", "lineages"]);
const quote = name => '"' + name.replaceAll('"', '""') + '"';

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}

function checksum(value) {
  return createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
}

function equalRow(left, right) {
  const content = ({ created_at, updated_at, imported_at, ...row }) => row;
  return checksum(content(left)) === checksum(content(right));
}

function validate(bundle, workId) {
  if (bundle.format !== "qafaseh-literary-content" || bundle.version !== 2 ||
      bundle.workId !== workId || checksum(bundle.tables) !== bundle.manifest?.sha256 ||
      Object.keys(bundle.tables).sort().join() !== [...tables].sort().join()) {
    throw new Error("Bundle identity, tables or checksum invalid");
  }
  const index = {};
  for (const table of tables) {
    const rows = bundle.tables[table];
    if (!Array.isArray(rows) || rows.length !== bundle.manifest.counts[table]) throw new Error("Incorrect count: " + table);
    index[table] = new Map();
    for (const row of rows) {
      if (typeof row.id !== "string" || !row.id || index[table].has(row.id)) throw new Error("Invalid identity in " + table);
      index[table].set(row.id, row);
    }
  }
  const work = index.literary_works.get(workId);
  if (!work || index.literary_works.size !== 1 || index.literary_worlds.size !== 1 ||
      !index.literary_worlds.has(work.world_id)) throw new Error("Invalid work or world");
  const usedLineages = new Set(bundle.tables.characters.map(row => row.lineage_id).filter(Boolean));
  if (usedLineages.size !== index.lineages.size || [...usedLineages].some(id => !index.lineages.has(id))) {
    throw new Error("Invalid lineage scope");
  }
  for (const table of ["work_editions", "work_sections", "original_text_blocks", "characters", "stories"]) {
    if (bundle.tables[table].some(row => row.work_id !== workId)) throw new Error("Foreign work in " + table);
  }
  const links = {
    work_sections: { edition_id: "work_editions", parent_id: "work_sections" },
    original_text_blocks: { section_id: "work_sections", edition_id: "work_editions" },
    text_block_annotations: { text_block_id: "original_text_blocks" },
    story_sections: { story_id: "stories" },
    story_scenes: { story_id: "stories" },
    verses: { story_id: "stories", section_id: "story_sections" },
    story_characters: { story_id: "stories", character_id: "characters" },
    character_relations: { source_character_id: "characters", target_character_id: "characters" },
    relationships: { source_character_id: "characters", target_character_id: "characters" },
  };
  for (const [table, references] of Object.entries(links)) {
    for (const row of bundle.tables[table]) {
      for (const [field, target] of Object.entries(references)) {
        if (row[field] != null && !index[target].has(row[field])) {
          throw new Error(`Unresolved or cross-work dependency: ${table}/${row.id}.${field}`);
        }
      }
      if (table === "verses" && row.section_id && index.story_sections.get(row.section_id).story_id !== row.story_id) {
        throw new Error("Verse section belongs to another story: " + row.id);
      }
    }
  }
  return index;
}

function connection(workId, write) {
  const url = new URL(process.env.DATABASE_URL);
  if (!["postgresql:", "postgres:"].includes(url.protocol) || !url.hostname || url.pathname.length < 2 ||
      ["host", "port", "dbname", "service"].some(key => url.searchParams.has(key))) {
    throw new Error("Expected an explicit DATABASE_URL");
  }
  const target = `${url.hostname}:${url.port || "5432"}${url.pathname}`;
  if (write && process.env.CLASSICS_EXPECT_TARGET !== target) {
    throw new Error(`Set CLASSICS_EXPECT_TARGET to ${target} to authorize changes for ${workId}`);
  }
  return new pg.Client({ connectionString: url.toString(), connectionTimeoutMillis: 5000 });
}

async function exportBundle(client, workId, file) {
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  const data = {};
  for (const table of tables) {
    const result = await client.query(`SELECT to_jsonb(t) AS row FROM classics.${table} t WHERE ${scopes[table]} ORDER BY id`, [workId]);
    data[table] = result.rows.map(({ row }) => row);
  }
  const manifest = {
    counts: Object.fromEntries(tables.map(table => [table, data[table].length])),
    sha256: checksum(data),
  };
  const bundle = { format: "qafaseh-literary-content", version: 2, workId, manifest, tables: data };
  validate(bundle, workId);
  await client.query("COMMIT");
  await writeFile(file, JSON.stringify(bundle) + "\n", { flag: "wx", mode: 0o600 });
  return manifest;
}

async function importBundle(client, workId, file, options) {
  const bundle = JSON.parse(await readFile(file, "utf8"));
  validate(bundle, workId);
  const baseline = options.baseline
    ? validate(JSON.parse(await readFile(options.baseline, "utf8")), workId)
    : null;
  const readOnly = options["read-only"];
  await client.query(readOnly ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY" : "BEGIN");
  await client.query("SET LOCAL lock_timeout = '5s'");
  if (readOnly) {
    await client.query("SET LOCAL statement_timeout = '15s'");
  } else {
    await client.query(`LOCK TABLE ${tables.map(table => "classics." + table).join(", ")} IN SHARE ROW EXCLUSIVE MODE`);
  }
  const report = {};
  const plan = {};
  const conflicts = [];
  for (const table of tables) {
    const relation = "classics." + table;
    const columnResult = await client.query("SELECT attname FROM pg_attribute WHERE attrelid=to_regclass($1) AND attnum>0 AND NOT attisdropped ORDER BY attnum", [relation]);
    const columns = columnResult.rows.map(row => row.attname);
    const expectedKeys = [...columns].sort().join();
    const rows = bundle.tables[table];
    if (!columns.length || rows.some(row => Object.keys(row).sort().join() !== expectedKeys)) {
      throw new Error("Bundle schema differs from destination in " + table);
    }
    const result = await client.query(`SELECT to_jsonb(t) AS row FROM ${relation} t WHERE id=ANY($1::text[])`, [rows.map(row => row.id)]);
    const existing = new Map(result.rows.map(({ row }) => [row.id, row]));
    const counts = report[table] = { insert: 0, update: 0, skip: 0, conflict: 0 };
    const inserts = [];
    const updates = [];
    for (const row of rows) {
      const current = existing.get(row.id);
      const previous = baseline?.[table].get(row.id);
      if (!current) {
        if (!previous) { counts.insert++; inserts.push(row); continue; }
      } else if (equalRow(current, row)) {
        counts.skip++;
        continue;
      } else if (!shared.has(table) && previous && equalRow(current, previous)) {
        counts.update++;
        updates.push(row);
        continue;
      }
      counts.conflict++;
      conflicts.push({ table, id: row.id });
    }
    plan[table] = { relation, columns, inserts, updates };
  }
  if (conflicts.length) throw Object.assign(new Error("Destination conflicts"), { report, conflicts });

  if (readOnly) {
    await client.query("COMMIT");
    return report;
  }

  // Dry run uses the identical database constraints and rolls back the transaction.
  for (const table of tables) {
    const { relation, columns, inserts, updates } = plan[table];
    const writable = columns.filter(column => column !== "id" && column !== "created_at" && column !== "imported_at");
    for (let start = 0; start < inserts.length; start += 1000) {
      const batch = inserts.slice(start, start + 1000);
      await client.query(`INSERT INTO ${relation} SELECT * FROM jsonb_populate_recordset(NULL::${relation}, $1::jsonb)`, [JSON.stringify(batch)]);
    }
    for (let start = 0; start < updates.length; start += 1000) {
      await client.query(`UPDATE ${relation} t SET ${writable.map(c => `${quote(c)}=s.${quote(c)}`).join(", ")}
        FROM jsonb_populate_recordset(NULL::${relation}, $1::jsonb) s WHERE t.id=s.id`, [JSON.stringify(updates.slice(start, start + 1000))]);
    }
  }
  await client.query("SET CONSTRAINTS ALL IMMEDIATE");
  await client.query(options.apply ? "COMMIT" : "ROLLBACK");
  return report;
}

async function main() {
  const { values, positionals: [command, workId, file, extra] } = parseArgs({
    allowPositionals: true,
    options: { "read-only": { type: "boolean" }, "dry-run": { type: "boolean" }, apply: { type: "boolean" }, baseline: { type: "string" } },
  });
  if (!["export", "import"].includes(command) || !/^[a-z0-9][a-z0-9-]{0,159}$/.test(workId ?? "") ||
      !file || extra || (command === "export" ? Object.keys(values).length : [values["read-only"], values["dry-run"], values.apply].filter(Boolean).length !== 1)) {
    throw new Error("Usage: export <work-id> <bundle> | import <work-id> <bundle> --read-only|--dry-run|--apply [--baseline <previous-export>]");
  }
  const client = connection(workId, command === "import" && !values["read-only"]);
  await client.connect();
  try {
    const result = command === "export"
      ? await exportBundle(client, workId, file)
      : await importBundle(client, workId, file, values);
    console.log(JSON.stringify({ command, workId, readOnly: Boolean(values["read-only"]), dryRun: Boolean(values["dry-run"]), result }));
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch(error => {
  console.error(JSON.stringify({ error: error.message, code: error.code, constraint: error.constraint, report: error.report, conflicts: error.conflicts }));
  process.exitCode = 1;
});
