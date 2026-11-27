import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {Pool} from "pg";
import {parse} from "dotenv";
const root=process.cwd();
const runtime=path.join(root,".local-upload-metadata/classics-runtime");
const reports=path.join(root,"qafaseh-classics-implementation");
const order=["lineages","characters","stories","story_sections","verses","story_characters","story_scenes","character_relations","relationships","media","contact_messages","site_settings","home_hero_slides","page_views"];
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
export function assertIsolated(url){const u=new URL(url);if(u.hostname!=="127.0.0.1"||u.port!=="15439"||u.pathname!=="/qafaseh_classics_integration")throw new Error("Destination is not the dedicated classics test cluster");}
const canonical=rows=>rows.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,k==="view_date"&&v instanceof Date?new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(v):v]).sort(([a],[b])=>a.localeCompare(b)))).sort((a,b)=>String(a.id??a.key).localeCompare(String(b.id??b.key)));
async function main(){
 const env=parse(await fs.readFile(path.join(root,".env.classics.local")));
 assertIsolated(env.DATABASE_URL);
 const source=JSON.parse(await fs.readFile(path.join(runtime,"source-snapshot.json"),"utf8"));
 for(const table of order){if(!Array.isArray(source[table]))throw Error("Missing source table: "+table);const ids=source[table].map(r=>r.id??r.key);if(new Set(ids).size!==ids.length)throw Error("Duplicate source identity: "+table);}
 const conflicts=[];
 const characters=new Map(source.characters.map(c=>[c.id,c]));
 for(const c of source.characters)for(const field of ["father_id","mother_id"]){if(c[field]&&!characters.has(c[field]))conflicts.push({entity:c.id,field,reason:"unresolved parent retained",target:c[field]});}
 for(const edge of source.relationships)if(edge.type==="parent_child"){const child=characters.get(edge.target_character_id);if(child?.father_id&&child.father_id!==edge.source_character_id&&child.mother_id!==edge.source_character_id)conflicts.push({entity:edge.id,reason:"graph parent differs from character parent; both retained"});}
 const pool=new Pool({connectionString:env.DATABASE_URL});
 try{
  const before={};for(const table of order)before[table]=Number((await pool.query(`SELECT count(*) FROM classics."${table}"`)).rows[0].count);
  if(process.argv.includes("--apply")){
   await pool.query("BEGIN");
   try{for(const table of order){const meta=(await pool.query("SELECT column_name,data_type FROM information_schema.columns WHERE table_schema='classics' AND table_name=$1",[table])).rows;const allowed=new Map(meta.map(c=>[c.column_name,c.data_type]));for(const row of source[table]){const cols=Object.keys(row);if(cols.some(c=>!allowed.has(c)))throw Error("Unknown column in "+table);const pk=table==="site_settings"?"key":"id";const vals=cols.map(c=>allowed.get(c)==="jsonb"?JSON.stringify(row[c]):row[c]);const updates=cols.filter(c=>c!==pk).map(c=>`"${c}"=EXCLUDED."${c}"`).join(",");await pool.query(`INSERT INTO classics."${table}" (${cols.map(c=>'"'+c+'"').join(",")}) VALUES (${cols.map((_,i)=>"$"+(i+1)).join(",")}) ON CONFLICT ("${pk}") DO UPDATE SET ${updates}`,vals);}}await pool.query("COMMIT");}catch(error){await pool.query("ROLLBACK");throw error;}
  }
  const result=[];for(const table of order){const target=(await pool.query(`SELECT * FROM classics."${table}"`)).rows;const sourceHash=hash(canonical(source[table]));const ids=new Set(source[table].map(r=>r.id??r.key));const columns=Object.keys(source[table][0]??{});const subset=target.filter(r=>ids.has(r.id??r.key)).map(r=>Object.fromEntries(columns.map(c=>[c,r[c]])));const targetHash=hash(canonical(subset));result.push({entity:table,source:source[table].length,before:before[table],imported:subset.length,matched:sourceHash===targetHash,sourceHash,targetHash,failed:0});}
  await fs.writeFile(path.join(reports,process.argv.includes("--apply")?"reconciliation.json":"migration-dry-run.json"),JSON.stringify({mode:process.argv.includes("--apply")?"APPLY":"DRY RUN",entities:result,conflicts},null,2));
  await fs.writeFile(path.join(reports,"id-map.json"),JSON.stringify(Object.fromEntries(order.map(table=>[table,source[table].map(row=>({sourceId:row.id??row.key,targetId:row.id??row.key,policy:"preserve identity"}))])),null,2));
  console.log(JSON.stringify({mode:process.argv.includes("--apply")?"APPLY":"DRY RUN",entities:result.map(({entity,source,imported,matched})=>({entity,source,imported,matched})),conflicts:conflicts.length}));
  if(process.argv.includes("--apply")&&result.some(r=>!r.matched))process.exitCode=1;
 }finally{await pool.end()}
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname.replace(/^\/(\w:)/,"$1")))await main();
