import fs from "node:fs/promises";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {Pool} from "pg";
import {parse} from "dotenv";
import {drizzle} from "drizzle-orm/node-postgres";
import {migrate} from "drizzle-orm/node-postgres/migrator";
import {assertIsolated} from "./classics-migrate.mjs";

const env=parse(await fs.readFile(".env.classics.local"));
assertIsolated(env.DATABASE_URL);
const bin=process.env.PG_BIN??"C:/Program Files/PostgreSQL/17/bin";
const directory=path.resolve(".local-upload-metadata/classics-runtime/migration-qa");
await fs.mkdir(path.join(directory,"meta"),{recursive:true});
const name=`classics_migration_qa_${Date.now()}`;
const url=`postgresql://classics_test@127.0.0.1:15439/${name}`;
const admin=new Pool({host:"127.0.0.1",port:15439,user:"classics_test",database:"postgres"});
await admin.query(`CREATE DATABASE "${name}"`);await admin.end();
const dump=spawnSync(path.join(bin,"pg_dump.exe"),["--schema-only","--schema=public","--no-owner","--no-privileges",env.DATABASE_URL],{encoding:"utf8",maxBuffer:20000000});
if(dump.status!==0)throw Error("Host schema extraction failed");
const pool=new Pool({connectionString:url});
try {
 await pool.query("CREATE EXTENSION IF NOT EXISTS pg_trgm");
 const restored=spawnSync(path.join(bin,"psql.exe"),["--set=ON_ERROR_STOP=1",url],{input:dump.stdout.replace("CREATE SCHEMA public;", "CREATE SCHEMA IF NOT EXISTS public;"),encoding:"utf8",maxBuffer:20000000});
 if(restored.status!==0)throw Error("Host schema restore failed: "+restored.stderr);
 const journal=JSON.parse(await fs.readFile("drizzle/meta/_journal.json","utf8"));
 const entries=journal.entries.filter(entry=>entry.idx>=80);
 await fs.writeFile(path.join(directory,"meta/_journal.json"),JSON.stringify({...journal,entries}));
 for(const entry of entries)await fs.copyFile(`drizzle/${entry.tag}.sql`,path.join(directory,`${entry.tag}.sql`));
 const db=drizzle(pool);
 await migrate(db,{migrationsFolder:directory});
 await migrate(db,{migrationsFolder:directory});
 const tables=Number((await pool.query("SELECT count(*) FROM information_schema.tables WHERE table_schema='classics'")).rows[0].count);
 const ledger=Number((await pool.query('SELECT count(*) FROM drizzle.__drizzle_migrations')).rows[0].count);
 if(tables!==16||ledger!==2)throw Error("Migration count mismatch");
 const result={status:"PASS",tables,ledger,migrateRuns:2,hostSchema:"isolated host public schema",database:name};
 await fs.writeFile("qafaseh-classics-implementation/migration-qa.json",JSON.stringify(result,null,2));
 console.log(JSON.stringify(result));
}finally{await pool.end();}
