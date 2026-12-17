import type { PoolClient } from "pg";
import { isDeepStrictEqual } from "node:util";
import { normalizeLiteraryText } from "./normalize";
import { sourceReport, validateSource } from "./source";

/** Caller owns one transaction, so interruption cannot leave a partial edition. */
export async function importLiterarySource(client: PoolClient, input: unknown) {
  const source = validateSource(input); const report = sourceReport(source);
  const { sectionRows, rows } = sourceRecords(source);
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [source.editionId]);
  const existing = (await client.query("SELECT source_revision,publication_status FROM classics.work_editions WHERE id=$1 FOR UPDATE", [source.editionId])).rows[0];
  if (existing?.publication_status === "published") throw Error("Cannot overwrite a published edition");
  if (existing && existing.source_revision !== source.revision) throw Error("Use a new edition identity for a new source revision");
  await client.query(`INSERT INTO classics.work_editions(id,work_id,slug,title,editor,source_provider,source_url,source_revision,license,attribution,text_checksum,section_count,block_count,couplet_count,hemistich_count)
    VALUES($1,$2,$1,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT(id) DO NOTHING`,
    [source.editionId,source.workId,source.title,source.editor ?? null,source.provider,source.sourceUrl,source.revision,source.license ?? null,source.attribution,report.checksum,report.sections,report.blocks,report.couplets,report.hemistichs]);
  await client.query(`INSERT INTO classics.work_sections(id,work_id,edition_id,parent_id,source_id,slug,full_path,title,normalized_title,depth,sort_order,global_order,has_text,block_count,couplet_count,metadata)
    SELECT id,work_id,edition_id,parent_id,source_id,slug,full_path,title,normalized_title,depth,sort_order,global_order,has_text,block_count,couplet_count,metadata FROM jsonb_to_recordset($1::jsonb) AS r(id text,work_id text,edition_id text,parent_id text,source_id text,slug text,full_path text,title text,normalized_title text,depth int,sort_order int,global_order int,has_text boolean,block_count int,couplet_count int,metadata jsonb) ON CONFLICT(id) DO UPDATE SET normalized_title=EXCLUDED.normalized_title`, [JSON.stringify(sectionRows)]);
  for(let offset=0;offset<rows.length;offset+=1000) await client.query(`INSERT INTO classics.original_text_blocks(id,work_id,edition_id,section_id,source_id,block_kind,sort_order,verse_number,hemistich_position,hemistich_first,hemistich_second,body,normalized_text,metadata)
    SELECT id,work_id,edition_id,section_id,source_id,block_kind,sort_order,verse_number,hemistich_position,hemistich_first,hemistich_second,body,normalized_text,metadata FROM jsonb_to_recordset($1::jsonb) AS r(id text,work_id text,edition_id text,section_id text,source_id text,block_kind text,sort_order int,verse_number int,hemistich_position text,hemistich_first text,hemistich_second text,body text,normalized_text text,metadata jsonb) ON CONFLICT(id) DO UPDATE SET normalized_text=EXCLUDED.normalized_text`,[JSON.stringify(rows.slice(offset,offset+1000))]);
  return verifyLiterarySource(client, source);
}

/** Read-only source comparison; does not acquire write locks or refresh search keys. */
export async function verifyLiterarySource(client: PoolClient, input: unknown) {
  const source = validateSource(input); const report = sourceReport(source);
  const { sectionId, blockId, sectionRows, rows } = sourceRecords(source);
  const edition = (await client.query("SELECT * FROM classics.work_editions WHERE id=$1", [source.editionId])).rows[0];
  for (const [key, value] of Object.entries({ work_id: source.workId, title: source.title, editor: source.editor ?? null, source_provider: source.provider, source_url: source.sourceUrl, source_revision: source.revision, text_checksum: report.checksum, section_count: report.sections, block_count: report.blocks, couplet_count: report.couplets, hemistich_count: report.hemistichs })) {
    if (edition?.[key] !== value) throw Error(`Edition integrity mismatch: ${key}`);
  }
  const actualSections = (await client.query("SELECT * FROM classics.work_sections WHERE edition_id=$1 ORDER BY global_order,id",[source.editionId])).rows;
  const actualBlocks = (await client.query("SELECT * FROM classics.original_text_blocks WHERE edition_id=$1 ORDER BY section_id,sort_order,id",[source.editionId])).rows;
  const actualMap = new Map(actualBlocks.map(b=>[b.id,b]));
  if(actualSections.length!==sectionRows.length || actualBlocks.length!==rows.length) throw Error("Source/database count mismatch");
  for (const expected of sectionRows) compareSourceRecord("Section", expected, actualSections.find(s => s.id === expected.id));
  for (const expected of rows) compareSourceRecord("Text", expected, actualMap.get(expected.id));
  const databaseSource=validateSource({...source,sections:source.sections.map(section=>{
    const stored=actualSections.find(s=>s.id===sectionId(section.sourceId))!;
    return {sourceId:stored.source_id,parentId:stored.parent_id ? actualSections.find(s=>s.id===stored.parent_id)!.source_id : null,path:stored.full_path,title:stored.title,sourceUrl:stored.metadata.sourceUrl??undefined,sourceName:stored.metadata.sourceName??undefined,
      blocks:section.blocks.map(block=>{const storedBlock=actualMap.get(blockId(block.sourceId))!;return {sourceId:storedBlock.source_id,kind:storedBlock.block_kind,first:storedBlock.hemistich_first??undefined,second:storedBlock.hemistich_second??undefined,body:storedBlock.body??undefined,position:storedBlock.hemistich_position??undefined,verseIds:block.verseIds ? storedBlock.metadata.verseIds : undefined};})};
  })});
  const databaseChecksum=sourceReport(databaseSource).checksum;
  if(databaseChecksum!==report.checksum) throw Error("Reconstructed database checksum differs from source");
  return {...report,databaseChecksum,importedSections:actualSections.length,importedBlocks:actualBlocks.length,missing:0,duplicates:0,empty:0,incorrectOrdering:0,invalidRelationships:0,integrity:"exact source fields and reconstructed SHA-256 compared",publicationStatus:edition.publication_status,verificationStatus:edition.verification_status};
}

function compareSourceRecord(
  kind: string,
  expected: { id: string; metadata: Record<string, unknown> },
  actual: Record<string, unknown> | undefined,
) {
  const { metadata, ...fields } = expected;
  for (const [key, value] of Object.entries(fields)) {
    if (!isDeepStrictEqual(actual?.[key], value)) throw Error(`${kind} integrity mismatch: ${expected.id}/${key}`);
  }
  const stored = actual?.metadata as Record<string, unknown> | undefined;
  for (const [key, value] of Object.entries(metadata)) {
    if (!isDeepStrictEqual(stored?.[key], value)) throw Error(`${kind} integrity mismatch: ${expected.id}/metadata.${key}`);
  }
}

function sourceRecords(source: ReturnType<typeof validateSource>) {
  const sectionId = (id: string) => `${source.editionId}:s:${id}`;
  const blockId = (id: string) => `${source.editionId}:b:${id}`;
  const sectionRows = source.sections.map((s,i) => ({id:sectionId(s.sourceId),work_id:source.workId,edition_id:source.editionId,parent_id:s.parentId ? sectionId(s.parentId) : null,source_id:s.sourceId,slug:s.path.split("/").at(-1),full_path:s.path,title:s.title,normalized_title:normalizeLiteraryText(s.title),depth:s.path.split("/").length-1,sort_order:i,global_order:i,has_text:s.blocks.length>0,block_count:s.blocks.length,couplet_count:s.blocks.filter(b=>b.kind==="couplet").length,metadata:{sourceUrl:s.sourceUrl??null,sourceName:s.sourceName??null}}));
  const rows = source.sections.flatMap(s => s.blocks.map((b,i)=>({id:blockId(b.sourceId),work_id:source.workId,edition_id:source.editionId,section_id:sectionId(s.sourceId),source_id:b.sourceId,block_kind:b.kind,sort_order:i,verse_number:i+1,hemistich_position:b.position??null,hemistich_first:b.first??null,hemistich_second:b.second??null,body:b.body??null,normalized_text:normalizeLiteraryText([b.first,b.second,b.body].filter(Boolean).join(" ")),metadata:{verseIds:b.verseIds??[]}})));
  return { sectionId, blockId, sectionRows, rows };
}
