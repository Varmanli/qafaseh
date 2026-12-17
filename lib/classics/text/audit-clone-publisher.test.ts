import test from 'node:test';
import assert from 'node:assert/strict';
import { Pool } from 'pg';
import { resolve } from 'node:path';
import { fingerprint, publishApprovedOnAuditClone, executePublisher } from './audit-clone-publisher';

test('audit clone publisher checks source fingerprint, remains idempotent and rolls back conflicts', { skip: !process.env.AUDIT_CLONE_DATABASE_URL }, async () => {
  const target = new URL(process.env.AUDIT_CLONE_DATABASE_URL!);
  assert.ok(['127.0.0.1','localhost'].includes(target.hostname));
  assert.ok(['5432', '15439'].includes(target.port));
  assert.match(target.pathname, /^\/qafaseh_restore_audit_[a-z0-9]+$/);
  const pool = new Pool({connectionString: target.toString()});
  const client = await pool.connect();
  let testBlockId: string | undefined;
  let testDraftId: string | undefined;
  try {
    const candidate = (await client.query(`SELECT b.id AS block_id,b.section_id,b.edition_id,a.id AS draft_id,s.metadata AS section_metadata
      FROM classics.original_text_blocks b JOIN classics.work_sections s ON s.id=b.section_id
      JOIN classics.text_block_annotations a ON a.text_block_id=b.id AND a.annotation_type='meaning_draft'
      WHERE b.edition_id='shahnameh-ganjoor-d275703c5b53' AND coalesce((a.metadata->>'needsHumanReview')::boolean,false)=false
      AND NOT EXISTS (SELECT 1 FROM classics.text_block_annotations p WHERE p.text_block_id=b.id AND p.annotation_type='meaning') LIMIT 1`)).rows[0];
    assert.ok(candidate);
    testBlockId=candidate.block_id; testDraftId=candidate.draft_id;
    const block=(await client.query('SELECT id,block_kind,hemistich_first,hemistich_second,body FROM classics.original_text_blocks WHERE id=$1',[candidate.block_id])).rows[0];
    const draft=(await client.query('SELECT id,body,metadata FROM classics.text_block_annotations WHERE id=$1',[candidate.draft_id])).rows[0];
    const manifest={status:'approved' as const,editionId:candidate.edition_id,reviewer:'isolated test',reviewedAt:'2026-12-06T00:00:00Z',sections:[{status:'approved' as const,sectionId:candidate.section_id,fingerprint:fingerprint(candidate.section_metadata.editorialDraft),publishNarrative:false,meanings:[{status:'approved' as const,blockId:block.id,draftId:draft.id,fingerprint:fingerprint({block,draft})}]}]};
    const other=(await client.query(`SELECT b.id,b.block_kind,b.hemistich_first,b.hemistich_second,b.body FROM classics.original_text_blocks b
      WHERE b.section_id=$1 AND b.id<>$2 AND EXISTS (SELECT 1 FROM classics.text_block_annotations a WHERE a.text_block_id=b.id AND a.annotation_type='meaning_draft' AND coalesce((a.metadata->>'needsHumanReview')::boolean,false)=false)
      AND NOT EXISTS (SELECT 1 FROM classics.text_block_annotations a WHERE a.text_block_id=b.id AND a.annotation_type='meaning') LIMIT 1`,[candidate.section_id,block.id])).rows[0];
    assert.ok(other);
    const otherDraft=(await client.query("SELECT id,body,metadata FROM classics.text_block_annotations WHERE text_block_id=$1 AND annotation_type='meaning_draft'",[other.id])).rows[0];
    const testId=`audit-publisher-test-${Date.now()}`;
    await client.query("INSERT INTO classics.text_block_annotations(id,text_block_id,annotation_type,body) VALUES($1,$2,'meaning','existing conflict')",[testId,other.id]);
    try {
      await assert.rejects(publishApprovedOnAuditClone(client,{...manifest,sections:[{...manifest.sections[0],meanings:[...manifest.sections[0].meanings,{status:'approved' as const,blockId:other.id,draftId:otherDraft.id,fingerprint:fingerprint({block:other,draft:otherDraft})}]}]}),/conflicts/);
      assert.equal((await client.query("SELECT count(*)::int AS n FROM classics.text_block_annotations WHERE text_block_id=$1 AND annotation_type='meaning'",[block.id])).rows[0].n,0);
      assert.equal((await client.query('SELECT body FROM classics.text_block_annotations WHERE id=$1',[testId])).rows[0].body,'existing conflict');
    } finally { await client.query('DELETE FROM classics.text_block_annotations WHERE id=$1',[testId]); }
    await assert.rejects(publishApprovedOnAuditClone(client,{...manifest,sections:[{...manifest.sections[0],meanings:[{...manifest.sections[0].meanings[0],fingerprint:'0'.repeat(64)}]}]}),/changed/);
    const flagged=(await client.query(`SELECT b.id,b.section_id,b.edition_id,b.block_kind,b.hemistich_first,b.hemistich_second,b.body,s.metadata AS section_metadata,a.id AS draft_id,a.body AS draft_body,a.metadata AS draft_metadata FROM classics.original_text_blocks b JOIN classics.work_sections s ON s.id=b.section_id JOIN classics.text_block_annotations a ON a.text_block_id=b.id AND a.annotation_type='meaning_draft' WHERE b.edition_id=$1 AND a.metadata->>'needsHumanReview'='true' LIMIT 1`,[candidate.edition_id])).rows[0];
    assert.ok(flagged);
    const flaggedBlock={id:flagged.id,block_kind:flagged.block_kind,hemistich_first:flagged.hemistich_first,hemistich_second:flagged.hemistich_second,body:flagged.body};
    const flaggedDraft={id:flagged.draft_id,body:flagged.draft_body,metadata:flagged.draft_metadata};
    await assert.rejects(publishApprovedOnAuditClone(client,{...manifest,sections:[{status:'approved' as const,sectionId:flagged.section_id,fingerprint:fingerprint(flagged.section_metadata.editorialDraft),publishNarrative:false,meanings:[{status:'approved' as const,blockId:flagged.id,draftId:flagged.draft_id,fingerprint:fingerprint({block:flaggedBlock,draft:flaggedDraft})}]}]}),/not eligible/);
    const duplicateId=`audit-publisher-duplicate-${Date.now()}`;
    await client.query("INSERT INTO classics.text_block_annotations(id,text_block_id,annotation_type,body,metadata) VALUES($1,$2,'meaning_draft',$3,$4::jsonb)",[duplicateId,block.id,draft.body,JSON.stringify(draft.metadata)]);
    try { await assert.rejects(publishApprovedOnAuditClone(client,manifest),/changed/); }
    finally { await client.query('DELETE FROM classics.text_block_annotations WHERE id=$1',[duplicateId]); }
    await assert.rejects(publishApprovedOnAuditClone(client,{...manifest, sections:[{...manifest.sections[0], fingerprint:'0'.repeat(64)}]}), /changed/);
    await assert.rejects(publishApprovedOnAuditClone(client, {...manifest, sections:[{...manifest.sections[0], meanings:[...manifest.sections[0].meanings, {status:'approved' as const,blockId:'missing',draftId:'missing',fingerprint:'0'.repeat(64)}]}]}), /changed/);
    assert.equal((await client.query("SELECT count(*)::int AS n FROM classics.text_block_annotations WHERE text_block_id=$1 AND annotation_type='meaning'",[block.id])).rows[0].n, 0);
    await publishApprovedOnAuditClone(client, manifest);
    await publishApprovedOnAuditClone(client, manifest);
    const rows=(await client.query("SELECT body,metadata FROM classics.text_block_annotations WHERE text_block_id=$1 AND annotation_type='meaning'",[block.id])).rows;
    assert.equal(rows.length,1); assert.equal(rows[0].body,draft.body); assert.deepEqual(rows[0].metadata,{...draft.metadata, publicationAudit:{reviewer:manifest.reviewer, reviewedAt:manifest.reviewedAt, fingerprint:manifest.sections[0].meanings[0].fingerprint, draftId:draft.id}});
    await client.query("UPDATE classics.text_block_annotations SET body='conflict' WHERE text_block_id=$1 AND annotation_type='meaning'",[block.id]);
    await assert.rejects(publishApprovedOnAuditClone(client,manifest),/conflicts/);
    assert.equal((await client.query("SELECT body FROM classics.text_block_annotations WHERE text_block_id=$1 AND annotation_type='meaning'",[block.id])).rows[0].body,'conflict');
  } finally {
    if (testBlockId && testDraftId) await client.query("DELETE FROM classics.text_block_annotations WHERE text_block_id=$1 AND annotation_type='meaning' AND metadata->'publicationAudit'->>'reviewer'='isolated test' AND metadata->'publicationAudit'->>'draftId'=$2",[testBlockId,testDraftId]);
    client.release(); await pool.end();
  }
});

test('audit clone narrative preserves reader fields and serializes concurrent publication', {skip: !process.env.AUDIT_CLONE_DATABASE_URL}, async () => {
  const target = new URL(process.env.AUDIT_CLONE_DATABASE_URL!);
  assert.ok(['127.0.0.1','localhost'].includes(target.hostname));
  assert.ok(['5432', '15439'].includes(target.port));
  assert.match(target.pathname,/^\/qafaseh_restore_audit_[a-z0-9]+$/);
  const pool=new Pool({connectionString:target.toString(),max:3});
  const admin=await pool.connect();
  const one=await pool.connect();
  const two=await pool.connect();
  const id=`audit-test-section-${Date.now()}-${Math.floor(Math.random()*1000000)}`;
  try {
    const source=(await admin.query(`SELECT id,edition_id,metadata->'editorialDraft' AS draft FROM classics.work_sections WHERE edition_id='shahnameh-ganjoor-d275703c5b53' AND metadata->'editorialDraft'->>'needsHumanReview'='false' AND length(metadata->'editorialDraft'->>'narrative')>0 AND length(metadata->'editorialDraft'->>'summary')>0 LIMIT 1`)).rows[0];
    assert.ok(source);
    const reader={narrative:'',summary:'',storySlug:'preserved-story',characterIds:['preserved-character'],banner:'/test',illustrations:['/test-image'],revision:null,custom:'preserved-custom'};
    const metadata={editorialDraft:source.draft,reader,fixtureMarker:id};
    await admin.query(`INSERT INTO classics.work_sections(id,work_id,edition_id,source_id,slug,full_path,title,normalized_title,section_type,depth,sort_order,global_order,has_text,block_count,couplet_count,metadata)
      SELECT $2,work_id,edition_id,$2,$2,$2,'Fixture','Fixture',section_type,depth,sort_order,global_order,true,0,0,$3::jsonb FROM classics.work_sections WHERE id=$1`,[source.id,id,JSON.stringify(metadata)]);
    const manifest={status:'approved' as const,editionId:source.edition_id,reviewer:'isolated test',reviewedAt:'2026-12-06T00:00:00Z',sections:[{status:'approved' as const,sectionId:id,fingerprint:fingerprint(source.draft),publishNarrative:true,meanings:[]}]};
    const proof={initial:{path:resolve('.local-upload-metadata/classics-text/pre-batch-395-400-20261203.dump'),sha256:'58b8cda9c18a2ea4c0e7fd9301f16fdfe1f6306d1ae099a508586df3da381169'},final:{path:resolve('.local-upload-metadata/classics-text/pre-editorial-audit-20261206-001214.dump'),sha256:'f54446b2d991b879600236333129d04727637158fda9cb1b0c877011dfc5e057'},pgRestorePath:'C:\\Program Files\\PostgreSQL\\17\\bin\\pg_restore.exe'};
    await assert.rejects(executePublisher(one,manifest,'clone',{...proof,initial:{...proof.initial,sha256:'0'.repeat(64)}}),/checksum/);
    await assert.rejects(executePublisher(one,{...manifest,status:'draft' as 'approved'},'clone'),/Invalid approval/);
    await assert.rejects(executePublisher(one,manifest,'local'),/pg_restore path required/);
    await assert.rejects(executePublisher(one,manifest,'local',proof),/designated local database/);
    await assert.rejects(executePublisher(one,{...manifest,sections:[{...manifest.sections[0],status:'draft' as 'approved'}]},'clone'),/Invalid approval/);
    await executePublisher(one,manifest,'clone',proof);
    await Promise.all([publishApprovedOnAuditClone(one,manifest),publishApprovedOnAuditClone(two,manifest)]);
    const first=(await admin.query('SELECT metadata FROM classics.work_sections WHERE id=$1',[id])).rows[0].metadata;
    assert.deepEqual({...first.reader, narrative:'',summary:'',revision:null},reader);
    assert.equal(first.reader.narrative,source.draft.narrative); assert.equal(first.reader.summary,source.draft.summary);
    assert.equal(first.editorialPublication.reviewer,'isolated test'); assert.equal(first.fixtureMarker,id);
    assert.ok(first.reader.revision);
    await publishApprovedOnAuditClone(one,manifest);
    assert.equal((await admin.query('SELECT metadata FROM classics.work_sections WHERE id=$1',[id])).rows[0].metadata.reader.revision,first.reader.revision);
    await admin.query("UPDATE classics.work_sections SET metadata=jsonb_set(metadata,'{reader,narrative}',to_jsonb('conflict'::text)) WHERE id=$1",[id]);
    await assert.rejects(publishApprovedOnAuditClone(one,manifest),/conflicts/);
    const after=(await admin.query('SELECT metadata FROM classics.work_sections WHERE id=$1',[id])).rows[0].metadata;
    assert.equal(after.reader.narrative,'conflict'); assert.equal(after.reader.summary,source.draft.summary);
  } finally {
    await admin.query("DELETE FROM classics.work_sections WHERE id=$1 AND metadata->>'fixtureMarker'=$1",[id]);
    one.release(); two.release(); admin.release(); await pool.end();
  }
});
