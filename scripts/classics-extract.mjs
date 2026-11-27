import fs from "node:fs/promises";
import path from "node:path";
import {Pool} from "pg";
import {parse} from "dotenv";
const sourceRoot=path.resolve(process.argv[2]??"../shahname");
const env=parse(await fs.readFile(path.join(sourceRoot,".env")));
const u=new URL(env.DATABASE_URL);if(!["localhost","127.0.0.1","[::1]"].includes(u.hostname))throw Error("This execution only permits a local read-only source");
const p=new Pool({connectionString:env.DATABASE_URL,connectionTimeoutMillis:5000});
try{await p.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
const tables=["lineages","characters","stories","story_sections","verses","story_characters","story_scenes","character_relations","relationships","media","contact_messages","site_settings","home_hero_slides","page_views"];
const data={};for(const table of tables){data[table]=(await p.query(`SELECT * FROM public."${table}"`)).rows;if(table==="page_views"){const dates=new Map((await p.query("SELECT id,view_date::text FROM page_views")).rows.map(r=>[r.id,r.view_date]));for(const row of data[table])row.view_date=dates.get(row.id);}}
await p.query("COMMIT");const destination=path.resolve(".local-upload-metadata/classics-runtime");await fs.mkdir(destination,{recursive:true});
const filename=path.join(destination,"source-snapshot.json");try{await fs.copyFile(filename,path.join(destination,`source-snapshot-before-${Date.now()}.json`))}catch(error){if(error.code!=="ENOENT")throw error;}
await fs.writeFile(filename,JSON.stringify(data,null,2));console.log(JSON.stringify({mode:"READ ONLY",counts:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.length]))}));
}catch(error){await p.query("ROLLBACK");throw error;}finally{await p.end();}
