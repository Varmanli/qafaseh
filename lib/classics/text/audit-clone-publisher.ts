import { createHash, randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { sectionContentSchema } from './section-content';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { devNull } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// Publishing requires an explicit reviewed manifest and verified backups.
export type ApprovedMeaning = { status: 'approved'; blockId: string; draftId: string; fingerprint: string };
export type ApprovedSection = { status: 'approved'; sectionId: string; fingerprint: string; meanings: ApprovedMeaning[]; publishNarrative: boolean };
export type ApprovalManifest = { status: 'approved'; editionId: string; reviewer: string; reviewedAt: string; sections: ApprovedSection[] };

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value as Record<string, unknown>).sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  return JSON.stringify(value);
}
export function fingerprint(value: unknown) { return createHash('sha256').update(canonical(value)).digest('hex'); }

export async function publishApprovedOnAuditClone(client: PoolClient, manifest: ApprovalManifest) { return executePublisher(client, manifest, 'clone'); }

export type BackupProof = { initial: {path: string; sha256: string}; final: {path: string; sha256: string}; pgRestorePath: string };
async function hashFile(path: string) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}
async function verifyBackups(proof: BackupProof) {
  if (!proof || !isAbsolute(proof.pgRestorePath)) throw Error('Absolute pg_restore path required');
  const paths = [];
  for (const backup of [proof.initial, proof.final]) {
    if (!backup || !isAbsolute(backup.path) || !/^[a-f0-9]{64}$/i.test(backup.sha256)) throw Error('Invalid backup proof');
    const path = await realpath(backup.path);
    if (!(await stat(path)).isFile() || await hashFile(path) !== backup.sha256.toLowerCase()) throw Error('Backup checksum mismatch');
    // Read and decompress the entire archive; this does not prove it was restored.
    await promisify(execFile)(proof.pgRestorePath, ['--file', devNull, path], {maxBuffer: 4 * 1024 * 1024});
    if (await hashFile(path) !== backup.sha256.toLowerCase()) throw Error('Backup changed during verification');
    paths.push(path);
  }
  if (paths[0] === paths[1]) throw Error('Initial and final backups must be separate files');
}

export async function executePublisher(client: PoolClient, manifest: ApprovalManifest, targetMode: 'clone' | 'local', backups?: BackupProof) {
  if (targetMode === 'local' || backups) await verifyBackups(backups!);
  if (manifest.status !== 'approved' || manifest.editionId !== 'shahnameh-ganjoor-d275703c5b53' || !manifest.reviewer?.trim() || !Number.isFinite(Date.parse(manifest.reviewedAt)) || !Array.isArray(manifest.sections) || !manifest.sections.length || manifest.sections.some(s => s.status !== 'approved' || typeof s.sectionId !== 'string' || !s.sectionId || typeof s.publishNarrative !== 'boolean' || !/^[a-f0-9]{64}$/.test(s.fingerprint) || !Array.isArray(s.meanings) || s.meanings.some(m => m.status !== 'approved' || typeof m.blockId !== 'string' || !m.blockId || typeof m.draftId !== 'string' || !m.draftId || !/^[a-f0-9]{64}$/.test(m.fingerprint)))) throw Error('Invalid approval manifest');
  if (new Set(manifest.sections.map(s => s.sectionId)).size !== manifest.sections.length) throw Error('Duplicate section approval');
  await client.query('BEGIN');
  try {
    const target = (await client.query('SELECT current_database() AS db, host(inet_server_addr()) AS host, inet_server_port() AS port')).rows[0];
    const designatedDatabase = targetMode === 'clone'
      ? [5432, 15439].includes(target.port) && /^qafaseh_restore_audit_[a-z0-9]+$/.test(target.db)
      : targetMode === 'local' && target.port === 5432 && target.db === 'qafaseh';
    if (!designatedDatabase || !['127.0.0.1', '::1'].includes(target.host)) throw Error('Publisher is restricted to its designated local database');
    // The schema has no unique (text_block_id, annotation_type) constraint. Serialize writers.
    await client.query('LOCK TABLE classics.text_block_annotations IN SHARE ROW EXCLUSIVE MODE');
    for (const section of manifest.sections) {
      if (new Set(section.meanings.map(m => m.blockId)).size !== section.meanings.length) throw Error('Duplicate block approval');
      const row = (await client.query('SELECT metadata FROM classics.work_sections WHERE id=$1 AND edition_id=$2 FOR UPDATE', [section.sectionId, manifest.editionId])).rows[0];
      if (!row) throw Error('Section not in edition');
      const draft = row.metadata?.editorialDraft;
      if (!draft || fingerprint(draft) !== section.fingerprint) throw Error('Section draft changed since review');
      if (section.publishNarrative) {
        if (draft.needsHumanReview || typeof draft.narrative !== 'string' || !draft.narrative.trim() || typeof draft.summary !== 'string' || !draft.summary.trim()) throw Error('Section is not eligible');
        const reader = row.metadata.reader ?? {};
        for (const key of ['narrative','summary']) if (reader[key] && reader[key] !== draft[key]) throw Error(`Existing ${key} conflicts`);
        const audit = { reviewer: manifest.reviewer, reviewedAt: manifest.reviewedAt, fingerprint: section.fingerprint };
        if (row.metadata.editorialPublication && canonical(row.metadata.editorialPublication) !== canonical(audit)) throw Error('Existing section publication audit conflicts');
        const next = { ...reader, narrative: draft.narrative, summary: draft.summary, revision: randomUUID() };
        sectionContentSchema.parse(next);
        if (reader.narrative !== draft.narrative || reader.summary !== draft.summary) await client.query("UPDATE classics.work_sections SET metadata=jsonb_set(jsonb_set(metadata,'{reader}',$2::jsonb),'{editorialPublication}',$3::jsonb),updated_at=now() WHERE id=$1", [section.sectionId, JSON.stringify(next), JSON.stringify(audit)]);
      }
      for (const approval of section.meanings) {
        const block = (await client.query('SELECT id,block_kind,hemistich_first,hemistich_second,body FROM classics.original_text_blocks WHERE id=$1 AND section_id=$2 AND edition_id=$3 FOR SHARE', [approval.blockId, section.sectionId, manifest.editionId])).rows[0];
        const drafts = (await client.query("SELECT id,body,metadata FROM classics.text_block_annotations WHERE text_block_id=$1 AND annotation_type='meaning_draft'", [approval.blockId])).rows;
        if (!block || drafts.length !== 1 || drafts[0].id !== approval.draftId || fingerprint({block,draft:drafts[0]}) !== approval.fingerprint) throw Error('Meaning or source changed since review');
        const d = drafts[0];
        if (!d.body.trim() || d.metadata?.needsHumanReview) throw Error('Meaning is not eligible');
        if (d.metadata?.publicationAudit) throw Error('Draft publication audit conflicts');
        const publishedMetadata = { ...d.metadata, publicationAudit: { reviewer: manifest.reviewer, reviewedAt: manifest.reviewedAt, fingerprint: approval.fingerprint, draftId: approval.draftId } };
        const existing = (await client.query("SELECT body,metadata FROM classics.text_block_annotations WHERE text_block_id=$1 AND annotation_type='meaning'", [approval.blockId])).rows;
        if (existing.length > 1) throw Error('Duplicate published meanings');
        if (existing.length && (existing[0].body !== d.body || canonical(existing[0].metadata) !== canonical(publishedMetadata))) throw Error('Existing published meaning conflicts');
        if (!existing.length) await client.query("INSERT INTO classics.text_block_annotations(id,text_block_id,annotation_type,body,metadata) VALUES($1,$2,'meaning',$3,$4::jsonb)", [randomUUID(), approval.blockId, d.body, JSON.stringify(publishedMetadata)]);
      }
    }
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
}

