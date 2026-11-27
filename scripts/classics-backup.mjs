import fs from "node:fs/promises";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {Pool} from "pg";
import {parse} from "dotenv";
import {assertIsolated} from "./classics-migrate.mjs";
const env=parse(await fs.readFile(".env.classics.local"));assertIsolated(env.DATABASE_URL);
const bin=process.env.PG_BIN??"C:/Program Files/PostgreSQL/17/bin";
const directory=path.resolve(".local-upload-metadata/classics-runtime/backups");await fs.mkdir(directory,{recursive:true});
const stamp=Date.now();const file=path.join(directory,`classics-${stamp}.dump`);
const dump=spawnSync(path.join(bin,"pg_dump.exe"),["--format=custom","--no-owner","--file",file,env.DATABASE_URL],{encoding:"utf8"});
if(dump.status!==0)throw Error("Backup failed");
const result={file,size:(await fs.stat(file)).size,restoreVerified:false};
if(process.argv.includes("--verify")){
 const name=`classics_restore_${stamp}`;
 const admin=new Pool({host:"127.0.0.1",port:15439,user:"classics_test",database:"postgres"});await admin.query(`CREATE DATABASE "${name}"`);await admin.end();
 const url=`postgresql://classics_test@127.0.0.1:15439/${name}`;
 const restored=spawnSync(path.join(bin,"pg_restore.exe"),["--no-owner","--exit-on-error","--dbname",url,file],{encoding:"utf8"});
 if(restored.status!==0)throw Error("Restore verification failed");
 const restoredPool=new Pool({connectionString:url});const original=new Pool({connectionString:env.DATABASE_URL});
 try{for(const table of ["characters","stories","story_sections","character_relations","relationships","media"]){const a=Number((await original.query(`SELECT count(*) FROM classics."${table}"`)).rows[0].count),b=Number((await restoredPool.query(`SELECT count(*) FROM classics."${table}"`)).rows[0].count);if(a!==b)throw Error("Restore count mismatch: "+table);}result.restoreVerified=true;}finally{await restoredPool.end();await original.end();}
}
await fs.writeFile(path.join(directory,"last-backup.json"),JSON.stringify(result,null,2));console.log(JSON.stringify({bytes:result.size,restoreVerified:result.restoreVerified}));
