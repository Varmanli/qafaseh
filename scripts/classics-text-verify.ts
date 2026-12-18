import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { parseEnv } from "node:util";
import { importLiterarySource } from "../lib/classics/text/importer";
import { normalizeLiteraryText } from "../lib/classics/text/normalize";

async function main() {
  const env=parseEnv(await fs.readFile(".env.classics.local","utf8"));const databaseUrl=env.DATABASE_URL;if(!databaseUrl)throw Error("DATABASE_URL missing from .env.classics.local");const u=new URL(databaseUrl);
  assert.equal(`${u.hostname}:${u.port}${u.pathname}`,"127.0.0.1:15439/qafaseh_classics_integration");
  const pool=new Pool({connectionString:env.DATABASE_URL});const client=await pool.connect();
  const fixture={provider:"test-fixture",revision:"test-1",workId:"shahnameh",editionId:"classics-transactional-test",title:"Private validation fixture",sourceUrl:"https://example.org",attribution:"Synthetic test prose; not literary source text",sections:[{sourceId:"root",parentId:null,path:"test",title:"test",blocks:[{sourceId:"paragraph-1",kind:"paragraph",body:"كِتاب ي\u200cك"}]}]};
  for(let i=2;i<=205;i++) fixture.sections[0].blocks.push({sourceId:`paragraph-${i}`,kind:"paragraph",body:`Test paragraph ${i}`});
  try{
    await client.query("BEGIN");
    const first=await importLiterarySource(client,fixture);
    const second=await importLiterarySource(client,fixture);
    assert.deepEqual(first,second);
    assert.equal(first.importedBlocks,205);
    const stored=(await client.query("SELECT body,normalized_text FROM classics.original_text_blocks WHERE edition_id=$1 AND source_id='paragraph-1'",[fixture.editionId])).rows[0];
    assert.equal(stored.body,fixture.sections[0].blocks[0].body);assert.equal(stored.normalized_text,normalizeLiteraryText(stored.body));
    for(const spelling of ["کتاب یک","كتاب يک","کتاب ي‌ک"]) assert.equal((await client.query("SELECT count(*)::int AS n FROM classics.original_text_blocks WHERE edition_id=$1 AND normalized_text LIKE $2",[fixture.editionId,`%${normalizeLiteraryText(spelling)}%`])).rows[0].n,1);
    assert.equal((await client.query("SELECT id FROM classics.original_text_blocks WHERE edition_id=$1 ORDER BY sort_order LIMIT 201 OFFSET 0",[fixture.editionId])).rowCount,201);
    assert.equal((await client.query("SELECT id FROM classics.original_text_blocks WHERE edition_id=$1 ORDER BY sort_order LIMIT 201 OFFSET 200",[fixture.editionId])).rowCount,5);
    const publicCount=async()=>Number((await client.query("SELECT count(*) FROM classics.work_editions e JOIN classics.literary_works w ON w.id=e.work_id WHERE e.id=$1 AND e.publication_status='published' AND e.verification_status='verified' AND w.publication_status='published'",[fixture.editionId])).rows[0].count);
    assert.equal(await publicCount(),0);
    await client.query("UPDATE classics.literary_works SET publication_status='published' WHERE id='shahnameh'");
    await client.query("UPDATE classics.work_editions SET publication_status='published' WHERE id=$1",[fixture.editionId]);
    assert.equal(await publicCount(),0);
    await client.query("UPDATE classics.work_editions SET verification_status='verified' WHERE id=$1",[fixture.editionId]);
    assert.equal(await publicCount(),1);
    await assert.rejects(()=>importLiterarySource(client,fixture),/published/);
    await client.query("UPDATE classics.work_editions SET publication_status='draft' WHERE id=$1",[fixture.editionId]);
    await assert.rejects(()=>importLiterarySource(client,{...fixture,revision:"changed"}),/revision/);
    const changed=structuredClone(fixture);changed.sections[0].blocks[0].body="changed";
    await assert.rejects(()=>importLiterarySource(client,changed),/integrity/);
    await client.query("ROLLBACK");
    assert.equal((await client.query("SELECT count(*)::int AS n FROM classics.work_editions WHERE id=$1",[fixture.editionId])).rows[0].n,0);
    console.log(JSON.stringify({idempotency:true,originalText:true,normalization:true,searchVariants:true,boundedPagination:true,draftHidden:true,unverifiedHidden:true,publishedVerifiedVisible:true,publishedOverwriteRejected:true,revisionOverwriteRejected:true,corruptionDetected:true,rollbackVerified:true}));
  }finally{await client.query("ROLLBACK");client.release();await pool.end();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
