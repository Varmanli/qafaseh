import fs from "node:fs/promises";
import { Pool } from "pg";
import { parseEnv } from "node:util";
import { createHash } from "node:crypto";
import { validateSource, sourceReport } from "../lib/classics/text/source";
import { importLiterarySource, verifyLiterarySource } from "../lib/classics/text/importer";

async function main() {
  const [command, file] = process.argv.slice(2);
  if (!command) throw Error("Usage: tsx scripts/classics-text.ts inspect|migrate|dry-run|import|publish [source.json|edition-id]");
  if (["dry-run", "import", "publish", "verify"].includes(command) && (await fs.stat(file)).size > 128 * 1024 * 1024) throw Error("Source file exceeds 128 MiB");
  const source = ["dry-run","import","publish","verify"].includes(command) ? validateSource(JSON.parse(await fs.readFile(file,"utf8"))) : null;
  if(command==="dry-run") { console.log(JSON.stringify(sourceReport(source!),null,2)); return; }
  if(!["inspect","migrate","import","publish","verify"].includes(command)) throw Error("Unknown command");
  // Never inherit the application's production DATABASE_URL.
  const env=parseEnv(await fs.readFile(".env.classics.local","utf8"));
  const databaseUrl=env.DATABASE_URL;
  if(!databaseUrl) throw Error("DATABASE_URL missing from .env.classics.local");
  const u=new URL(databaseUrl);
  if(u.hostname!=="127.0.0.1" || u.port!=="15439" || u.pathname!=="/qafaseh_classics_integration") throw Error("Requires dedicated local classics development cluster");
  const pool=new Pool({connectionString:env.DATABASE_URL,connectionTimeoutMillis:5000});const client=await pool.connect();
  try {
    const target=(await client.query("SELECT current_database(),inet_server_addr(),inet_server_port()" )).rows[0];
    console.log(JSON.stringify({target}));
    if(command==="inspect") {
      console.log(JSON.stringify({ledger:(await client.query("SELECT * FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 3")).rows,tables:(await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='classics' AND table_name IN ('work_editions','work_sections','original_text_blocks')")).rows}));
      console.log(JSON.stringify({baselineColumns:(await client.query("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='classics' AND table_name IN ('literary_worlds','literary_works','characters','stories') AND column_name IN ('id','world_id','work_id','title','slug','catalog_book_id','author_reference_id') ORDER BY table_name,column_name")).rows,works:(await client.query("SELECT id,world_id,title FROM classics.literary_works")).rows}));
      if((await client.query("SELECT to_regclass('classics.work_editions') AS t")).rows[0].t) console.log(JSON.stringify((await client.query("SELECT id,publication_status,verification_status,section_count,block_count FROM classics.work_editions")).rows));
      return;
    }
    await client.query(command === "verify" ? "BEGIN READ ONLY" : "BEGIN");
    let importReport: Awaited<ReturnType<typeof importLiterarySource>> | undefined;
    try {
      if(command==="migrate") {
        const preservedTables=["characters","stories","verses","lineages"];
        const fingerprints=async()=>Promise.all(preservedTables.map(async table=>({table,...(await client.query(`SELECT count(*)::int AS count,md5(coalesce(jsonb_agg(to_jsonb(t) ORDER BY id)::text,'[]')) AS checksum FROM classics.${table} t`)).rows[0]})));
        const before=await fingerprints();
        const journal=JSON.parse(await fs.readFile("drizzle/meta/_journal.json","utf8"));
        const entry=journal.entries.find((e:{tag:string})=>e.tag==="0082_classics_text_infrastructure");
        await client.query("SELECT pg_advisory_xact_lock(hashtext('classics-text-migration'))");
        const migration=await fs.readFile("drizzle/0082_classics_text_infrastructure.sql","utf8");
        const hash=createHash("sha256").update(migration).digest("hex");
        const applied=(await client.query("SELECT hash FROM drizzle.__drizzle_migrations WHERE created_at=$1",[entry.when])).rows;
        if(applied.length && applied[0].hash!==hash) throw Error("Migration ledger checksum differs");
        if(!applied.length){
          const previous=journal.entries.find((e:{idx:number})=>e.idx===81);
          if(!(await client.query("SELECT 1 FROM drizzle.__drizzle_migrations WHERE created_at=$1",[previous.when])).rowCount) {
            if(!process.argv.includes("--existing-baseline")) throw Error("Prior migration is unledgered; inspect the restored development baseline first");
            const columns=(await client.query("SELECT table_name||'.'||column_name AS name FROM information_schema.columns WHERE table_schema='classics'")).rows.map(r=>r.name);
            for(const name of ["literary_worlds.id","literary_worlds.slug","literary_works.id","literary_works.world_id","literary_works.catalog_book_id","characters.work_id","stories.work_id"]) if(!columns.includes(name)) throw Error(`Restored baseline is incomplete: ${name}`);
            if(!(await client.query("SELECT 1 FROM classics.literary_works WHERE id='shahnameh' AND world_id='ferdowsi'")).rowCount) throw Error("Restored Shahnameh baseline is missing");
            console.log(JSON.stringify({baseline:"existing restored development schema verified; earlier history left unchanged"}));
          }
          for(const statement of migration.split("--> statement-breakpoint")) if(statement.trim()) await client.query(statement);
          await client.query("INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES($1,$2)",[hash,entry.when]);
        }
        const after=await fingerprints();
        if(JSON.stringify(before)!==JSON.stringify(after)) throw Error("Encyclopedia preservation check failed");
        console.log(JSON.stringify({migration:entry.tag,alreadyApplied:!!applied.length,preserved:after}));
      } else if(command==="verify") importReport = await verifyLiterarySource(client,source);
      else if(command==="import") importReport = await importLiterarySource(client,source);
      else {
        // Rights evidence is deliberately an explicit local operator decision.
        const evidence=process.argv[4];
        if(!evidence || !/^https:\/\//.test(evidence)) throw Error("Publication requires a rights-evidence HTTPS URL");
        if(!source?.license) throw Error("Publication requires documented license in the validated source manifest");
        if(!process.argv.includes("--confirm-rights")) throw Error("Explicit --confirm-rights required after independent rights review");
        const validation = await importLiterarySource(client, source);
        if(!validation.importedBlocks) throw Error("Cannot publish an empty edition");
        await client.query("UPDATE classics.work_editions SET publication_status='published',verification_status='verified',rights_notes=$2,license=$3 WHERE id=$1",[source.editionId,evidence,source.license]);
        await client.query("UPDATE classics.literary_works SET publication_status='published' WHERE id=$1",[source.workId]);
      }
      await client.query("COMMIT");
      if(importReport) {
        await fs.mkdir(".local-upload-metadata/classics-text",{recursive:true});
        await fs.writeFile(`.local-upload-metadata/classics-text/${command}-${Date.now()}.json`,JSON.stringify({completedAt:new Date().toISOString(),...importReport},null,2));
        console.log(JSON.stringify(importReport,null,2));
      }
    } catch(error) {await client.query("ROLLBACK");throw error;}
  } finally {client.release();await pool.end();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
