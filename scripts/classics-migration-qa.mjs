import fs from "node:fs/promises";
import path from "node:path";
import {spawn, spawnSync} from "node:child_process";
import {Pool} from "pg";
import {parse} from "dotenv";
import {drizzle} from "drizzle-orm/node-postgres";
import {migrate} from "drizzle-orm/node-postgres/migrator";
import {assertIsolated} from "./classics-migrate.mjs";

async function appSmoke(databaseUrl, enabled) {
 const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3102'],{env:{...process.env,...env,DATABASE_URL:databaseUrl,CLASSICS_ENABLED:String(enabled),APP_URL:'http://127.0.0.1:3102',NEXT_PUBLIC_APP_URL:'http://127.0.0.1:3102'},stdio:'ignore'});
 try {
  let ready=false;
  for(let i=0;i<40;i++){try{const response=await fetch('http://127.0.0.1:3102/',{signal:AbortSignal.timeout(5000)});if(response.status===200){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,500));}
  if(!ready)throw Error('Application rollback smoke did not become ready');
  const response=await fetch('http://127.0.0.1:3102/classics/ferdowsi',{signal:AbortSignal.timeout(15000)});
  if(response.status!==(enabled?200:404))throw Error('Application feature state mismatch: '+response.status);
 }finally{child.kill();await new Promise(resolve=>{if(child.exitCode!==null)resolve();else child.once('exit',resolve);});}
}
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
 const beforeBackup=path.join(directory,`before-${Date.now()}.dump`);
 const backup=spawnSync(path.join(bin,"pg_dump.exe"),["--format=custom","--no-owner","--file",beforeBackup,url],{encoding:"utf8"});
 if(backup.status!==0)throw Error("Pre-migration backup failed");
 const db=drizzle(pool);
 await migrate(db,{migrationsFolder:directory});
 await migrate(db,{migrationsFolder:directory});
 const tables=Number((await pool.query("SELECT count(*) FROM information_schema.tables WHERE table_schema='classics'")).rows[0].count);
 const ledger=Number((await pool.query('SELECT count(*) FROM drizzle.__drizzle_migrations')).rows[0].count);
 if(tables!==16||ledger!==2)throw Error("Migration count mismatch");
 const rollbackName=name+'_rollback';
 const adminRollback=new Pool({host:"127.0.0.1",port:15439,user:"classics_test",database:"postgres"});
 await adminRollback.query('CREATE DATABASE "'+rollbackName+'"');await adminRollback.end();
 const rollbackUrl='postgresql://classics_test@127.0.0.1:15439/'+rollbackName;
 const restoredBackup=spawnSync(path.join(bin,"pg_restore.exe"),["--no-owner","--exit-on-error","--dbname",rollbackUrl,beforeBackup],{encoding:"utf8"});
 if(restoredBackup.status!==0)throw Error("Rollback restore failed");
 const rollbackPool=new Pool({connectionString:rollbackUrl});
 try {
  const absent=await rollbackPool.query("SELECT to_regclass('classics.characters') AS table_name");
  if(absent.rows[0].table_name!==null)throw Error("Rollback did not restore pre-migration schema");
  await rollbackPool.query('SELECT count(*) FROM "CatalogBook"');
  await appSmoke(rollbackUrl,false);
  await migrate(drizzle(rollbackPool),{migrationsFolder:directory});
  await migrate(drizzle(rollbackPool),{migrationsFolder:directory});
  const replay=Number((await rollbackPool.query("SELECT count(*) FROM information_schema.tables WHERE table_schema='classics'")).rows[0].count);
  const work=(await rollbackPool.query("SELECT id FROM classics.literary_works WHERE id='shahnameh'")).rowCount;
  if(replay!==16||work!==1)throw Error("Replay smoke failed");
  await appSmoke(rollbackUrl,true);
 }finally{await rollbackPool.end();}
 const result={rollbackRestore:true,preMigrationSchemaVerified:true,replayRuns:2,sqlSmoke:true,applicationBeforeAfterSmoke:true,status:"PASS",tables,ledger,migrateRuns:2,hostSchema:"isolated host public schema",database:name};
 await fs.writeFile("qafaseh-classics-implementation/migration-qa.json",JSON.stringify(result,null,2));
 console.log(JSON.stringify(result));
}finally{await pool.end();}
