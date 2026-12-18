#!/usr/bin/env node
/**
 * Standalone, transactional, additive, idempotent publisher for Shahnameh
 * editorial drafts (work_sections.metadata.editorialDraft & text_block_annotations
 * annotation_type='meaning_draft') -> published reader fields & 'meaning' rows.
 *
 * Strictly scoped to classics.work_sections and classics.text_block_annotations
 * for work_id='shahnameh' / edition_id='shahnameh-ganjoor-d275703c5b53'.
 * Never modifies user tables, never deletes or mutates meaning_draft / editorialDraft,
 * never overwrites existing published narratives/summaries/meanings, and preserves
 * needsHumanReview & reviewNote flags untouched.
 *
 * Modes:
 *   --read-only                  Inspect & report plan/conflicts/review flags (READ ONLY txn)
 *   --dry-run                    Execute full writes inside txn and ROLLBACK
 *   --apply [--rollback-out <p>] Execute full writes, COMMIT, and write rollback snapshot
 *   --verify                     Verify published coverage, constraints, and no duplicates
 *   --rollback <file> [--dry-run|--apply]  Revert ONLY this batch without full DB restore
 *
 * Safety guard for --apply (and --rollback --apply):
 *   Requires env CLASSICS_EXPECT_TARGET="<host>:<port>/<dbname>" matching DATABASE_URL.
 */

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import pg from "pg";

const WORK_ID = "shahnameh";
const EDITION_ID = "shahnameh-ganjoor-d275703c5b53";
const SUPERSEDED_READER_REVISIONS = new Set(["0fe2df5e-b0ff-4003-a937-480c05fb0f64"]);
const MAX_READER_TEXT_LENGTH = 30_000;
const BATCH_SIZE = 1000;

function deterministicUuid(seed) {
  const hex = createHash("sha256").update(seed).digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    "4" + hex.slice(13, 16),
    ((parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80).toString(16).padStart(2, "0") + hex.slice(18, 20),
    hex.slice(20, 32),
  ].join("-");
}

function sha256Json(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function createClient(write) {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL environment variable is required");
  const url = new URL(raw);
  if (
    !["postgresql:", "postgres:"].includes(url.protocol) ||
    !url.hostname ||
    url.pathname.length < 2 ||
    ["host", "port", "dbname", "service"].some((k) => url.searchParams.has(k))
  ) {
    throw new Error("Expected an explicit DATABASE_URL");
  }
  const target = `${url.hostname}:${url.port || "5432"}${url.pathname}`;
  if (write && process.env.CLASSICS_EXPECT_TARGET !== target) {
    throw new Error(`Refusing write: set CLASSICS_EXPECT_TARGET="${target}" to authorize changes`);
  }
  return {
    target,
    client: new pg.Client({ connectionString: url.toString(), connectionTimeoutMillis: 10_000 }),
  };
}

function validateSectionReaderPayload(reader, sectionId) {
  if (typeof reader.narrative === "string" && reader.narrative.length > MAX_READER_TEXT_LENGTH) {
    throw new Error(`Section ${sectionId} narrative exceeds ${MAX_READER_TEXT_LENGTH} chars`);
  }
  if (typeof reader.summary === "string" && reader.summary.length > MAX_READER_TEXT_LENGTH) {
    throw new Error(`Section ${sectionId} summary exceeds ${MAX_READER_TEXT_LENGTH} chars`);
  }
}

function normalizeGlossary(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (item && typeof item === "object" && !Array.isArray(item) && typeof item.word === "string" && typeof item.meaning === "string") {
      const word = item.word.trim();
      const meaning = item.meaning.trim();
      if (word && meaning) out.push({ word, meaning });
    } else if (Array.isArray(item) && item.length >= 2 && typeof item[0] === "string" && typeof item[1] === "string") {
      const word = item[0].trim();
      const meaning = item[1].trim();
      if (word && meaning) out.push({ word, meaning });
    }
  }
  return out;
}

function normalizeNotes(raw) {
  if (typeof raw === "string") return raw.trim();
  if (Array.isArray(raw)) {
    return raw
      .filter((item) => typeof item === "string" && item.trim().length > 0)
      .map((item) => item.trim())
      .join("\n");
  }
  return "";
}

function buildPublishedAnnotationMetadata(draftRow, batchId, promotedAt) {
  const srcMeta = draftRow.metadata && typeof draftRow.metadata === "object" ? draftRow.metadata : {};
  const glossary = normalizeGlossary(srcMeta.glossary);
  const notes = normalizeNotes(srcMeta.notes);
  const needsHumanReview = Boolean(srcMeta.needsHumanReview);
  const reviewNote = typeof srcMeta.reviewNote === "string" ? srcMeta.reviewNote : "";

  // Preserve all existing editorial metadata & review flags; add promotion audit.
  const out = {
    ...srcMeta,
    glossary,
    notes,
    needsHumanReview,
    reviewNote,
    promotionAudit: {
      source: "classics-shahnameh-publish-drafts",
      batchId,
      promotedFromDraftId: draftRow.id,
      promotedAt,
    },
  };
  return out;
}

async function assertEditionAndIntegrity(client) {
  const edRes = await client.query(
    `SELECT id, work_id, publication_status, verification_status
     FROM classics.work_editions WHERE id = $1 AND work_id = $2`,
    [EDITION_ID, WORK_ID],
  );
  if (edRes.rowCount !== 1) {
    throw new Error(`Expected edition ${EDITION_ID} for work ${WORK_ID}`);
  }

  // Check for duplicate meaning_draft or duplicate meaning rows per block before modifying anything.
  const dupRes = await client.query(
    `SELECT a.annotation_type, count(*)::int AS duplicate_blocks
     FROM (
       SELECT a.text_block_id, a.annotation_type
       FROM classics.text_block_annotations a
       JOIN classics.original_text_blocks b ON b.id = a.text_block_id
       WHERE b.edition_id = $1 AND a.annotation_type IN ('meaning', 'meaning_draft')
       GROUP BY a.text_block_id, a.annotation_type
       HAVING count(*) > 1
     ) a
     GROUP BY a.annotation_type`,
    [EDITION_ID],
  );
  if (dupRes.rowCount > 0) {
    throw new Error(`Duplicate annotations detected before run: ${JSON.stringify(dupRes.rows)}`);
  }
  return edRes.rows[0];
}

async function buildPlan(client, batchId, promotedAt) {
  // 1. Load all Shahnameh sections
  const secRes = await client.query(
    `SELECT id, full_path, title, global_order, has_text, metadata
     FROM classics.work_sections
     WHERE work_id = $1 AND edition_id = $2
     ORDER BY global_order, id`,
    [WORK_ID, EDITION_ID],
  );

  const sectionUpdates = [];
  const sectionConflicts = { narratives: [], summaries: [] };
  const sectionStats = {
    totalSections: secRes.rowCount,
    textSections: 0,
    alreadyHasNarrative: 0,
    willPromoteNarrative: 0,
    willReplaceSupersededNarrative: 0,
    alreadyHasSummary: 0,
    willPromoteSummary: 0,
    sectionsNeedingHumanReview: 0,
    sectionsUpdated: 0,
    sectionsSkippedUnchanged: 0,
  };

  for (const row of secRes.rows) {
    if (!row.has_text) continue;
    sectionStats.textSections++;
    const meta = row.metadata && typeof row.metadata === "object" ? row.metadata : {};
    const draft = meta.editorialDraft && typeof meta.editorialDraft === "object" ? meta.editorialDraft : null;
    if (!draft) continue;

    if (draft.needsHumanReview) sectionStats.sectionsNeedingHumanReview++;

    const draftNarrative = typeof draft.narrative === "string" ? draft.narrative.trim() : "";
    const draftSummary = typeof draft.summary === "string" ? draft.summary.trim() : "";

    const hasPrevReader = Boolean(meta.reader && typeof meta.reader === "object");
    const prevReader = hasPrevReader ? structuredClone(meta.reader) : null;
    const nextReader = hasPrevReader ? structuredClone(meta.reader) : {};

    const existingNarrative = typeof nextReader.narrative === "string" ? nextReader.narrative.trim() : "";
    const existingSummary = typeof nextReader.summary === "string" ? nextReader.summary.trim() : "";
    const existingRevision = typeof nextReader.revision === "string" ? nextReader.revision : "";

    let changed = false;

    if (draftNarrative) {
      if (!existingNarrative) {
        nextReader.narrative = draftNarrative;
        sectionStats.willPromoteNarrative++;
        changed = true;
      } else if (existingNarrative !== draftNarrative && SUPERSEDED_READER_REVISIONS.has(existingRevision)) {
        nextReader.narrative = draftNarrative;
        sectionStats.willReplaceSupersededNarrative++;
        changed = true;
      } else {
        sectionStats.alreadyHasNarrative++;
        if (existingNarrative !== draftNarrative) {
          sectionConflicts.narratives.push({
            sectionId: row.id,
            globalOrder: row.global_order,
            fullPath: row.full_path,
            title: row.title,
            existingRevision,
            existingLength: existingNarrative.length,
            draftLength: draftNarrative.length,
            action: "preserved_existing",
          });
        }
      }
    }

    if (draftSummary) {
      if (!existingSummary) {
        nextReader.summary = draftSummary;
        sectionStats.willPromoteSummary++;
        changed = true;
      } else {
        sectionStats.alreadyHasSummary++;
        if (existingSummary !== draftSummary) {
          sectionConflicts.summaries.push({
            sectionId: row.id,
            globalOrder: row.global_order,
            fullPath: row.full_path,
            title: row.title,
            existingLength: existingSummary.length,
            draftLength: draftSummary.length,
            action: "preserved_existing",
          });
        }
      }
    }

    if (changed) {
      nextReader.revision = randomUUID();
      validateSectionReaderPayload(nextReader, row.id);
      sectionUpdates.push({
        sectionId: row.id,
        previousReader: prevReader,
        nextReader,
      });
      sectionStats.sectionsUpdated++;
    } else {
      sectionStats.sectionsSkippedUnchanged++;
    }
  }

  // 2. Load all Shahnameh blocks & annotations
  const blkRes = await client.query(
    `SELECT count(*)::int AS total_blocks FROM classics.original_text_blocks WHERE work_id = $1 AND edition_id = $2`,
    [WORK_ID, EDITION_ID],
  );
  const annRes = await client.query(
    `SELECT a.id, a.text_block_id, a.annotation_type, a.body, a.metadata, b.section_id
     FROM classics.text_block_annotations a
     JOIN classics.original_text_blocks b ON b.id = a.text_block_id
     WHERE b.work_id = $1 AND b.edition_id = $2 AND a.annotation_type IN ('meaning', 'meaning_draft')
     ORDER BY a.text_block_id, a.annotation_type`,
    [WORK_ID, EDITION_ID],
  );

  const existingMeanings = new Map();
  const draftMeanings = new Map();
  for (const row of annRes.rows) {
    if (row.annotation_type === "meaning") existingMeanings.set(row.text_block_id, row);
    else if (row.annotation_type === "meaning_draft") draftMeanings.set(row.text_block_id, row);
  }

  const annotationInserts = [];
  const annotationMetadataUpdates = [];
  const meaningConflicts = [];
  const meaningStats = {
    totalBlocks: blkRes.rows[0].total_blocks,
    totalDraftMeanings: draftMeanings.size,
    alreadyPublishedMeanings: existingMeanings.size,
    willInsertMeanings: 0,
    willInsertWithGlossary: 0,
    willInsertGlossaryItems: 0,
    willInsertWithNotes: 0,
    willEnrichExistingMeanings: 0,
    meaningsNeedingHumanReview: 0,
    conflictExistingDifferFromDraft: 0,
  };

  for (const [blockId, draftRow] of draftMeanings.entries()) {
    const srcMeta = draftRow.metadata && typeof draftRow.metadata === "object" ? draftRow.metadata : {};
    if (srcMeta.needsHumanReview) meaningStats.meaningsNeedingHumanReview++;

    const existing = existingMeanings.get(blockId);
    if (existing) {
      const existingMeta = existing.metadata && typeof existing.metadata === "object" ? existing.metadata : {};
      const existingGlossary = normalizeGlossary(existingMeta.glossary);
      const existingNotes = normalizeNotes(existingMeta.notes);
      const draftGlossary = normalizeGlossary(srcMeta.glossary);
      const draftNotes = normalizeNotes(srcMeta.notes);
      const bodyDiffers = (existing.body || "").trim() !== (draftRow.body || "").trim();

      const needsGlossary = existingGlossary.length === 0 && draftGlossary.length > 0;
      const needsNotes = existingNotes.length === 0 && draftNotes.length > 0;
      const needsReviewFlag = existingMeta.needsHumanReview === undefined && Boolean(srcMeta.needsHumanReview);

      if (needsGlossary || needsNotes || needsReviewFlag) {
        const nextMeta = {
          ...existingMeta,
          ...(needsGlossary ? { glossary: draftGlossary } : {}),
          ...(needsNotes ? { notes: draftNotes } : {}),
          ...(needsReviewFlag
            ? {
                needsHumanReview: Boolean(srcMeta.needsHumanReview),
                reviewNote: typeof srcMeta.reviewNote === "string" ? srcMeta.reviewNote : "",
              }
            : {}),
          enrichmentAudit: {
            source: "classics-shahnameh-publish-drafts",
            batchId,
            enrichedFromDraftId: draftRow.id,
            enrichedAt: promotedAt,
          },
        };
        annotationMetadataUpdates.push({
          annotationId: existing.id,
          textBlockId: blockId,
          previousMetadata: structuredClone(existingMeta),
          nextMetadata: nextMeta,
        });
        meaningStats.willEnrichExistingMeanings++;
      }

      if (bodyDiffers) {
        meaningStats.conflictExistingDifferFromDraft++;
        meaningConflicts.push({
          textBlockId: blockId,
          sectionId: draftRow.section_id,
          existingMeaningId: existing.id,
          draftMeaningId: draftRow.id,
          bodyDiffers,
          enrichedMetadata: needsGlossary || needsNotes || needsReviewFlag,
          action: "preserved_existing_body",
        });
      }
      continue;
    }

    const body = typeof draftRow.body === "string" ? draftRow.body.trim() : "";
    if (!body) continue;

    const metadata = buildPublishedAnnotationMetadata(draftRow, batchId, promotedAt);
    const id = deterministicUuid(`shahnameh-published-meaning:${EDITION_ID}:${blockId}`);
    annotationInserts.push({
      id,
      text_block_id: blockId,
      annotation_type: "meaning",
      body,
      metadata,
    });
    meaningStats.willInsertMeanings++;
    if (metadata.glossary.length > 0) {
      meaningStats.willInsertWithGlossary++;
      meaningStats.willInsertGlossaryItems += metadata.glossary.length;
    }
    if (metadata.notes.trim().length > 0) {
      meaningStats.willInsertWithNotes++;
    }
  }

  return {
    sectionStats,
    meaningStats,
    sectionUpdates,
    annotationInserts,
    annotationMetadataUpdates,
    conflicts: {
      sectionNarratives: sectionConflicts.narratives,
      sectionSummaries: sectionConflicts.summaries,
      existingMeaningsCount: meaningConflicts.length,
      existingMeaningsSample: meaningConflicts.slice(0, 20),
    },
  };
}

async function applyPlan(client, plan) {
  // 1. Update work_sections.metadata.reader in batches
  for (let i = 0; i < plan.sectionUpdates.length; i += BATCH_SIZE) {
    const batch = plan.sectionUpdates.slice(i, i + BATCH_SIZE);
    const ids = batch.map((item) => item.sectionId);
    const readers = batch.map((item) => JSON.stringify(item.nextReader));
    await client.query(
      `UPDATE classics.work_sections s
       SET metadata = jsonb_set(COALESCE(s.metadata, '{}'::jsonb), '{reader}', u.reader::jsonb, true),
           updated_at = now()
       FROM unnest($1::text[], $2::text[]) AS u(id, reader)
       WHERE s.id = u.id AND s.work_id = $3 AND s.edition_id = $4`,
      [ids, readers, WORK_ID, EDITION_ID],
    );
  }

  // 2. Enrich existing 'meaning' metadata (preserving body) in batches
  for (let i = 0; i < plan.annotationMetadataUpdates.length; i += BATCH_SIZE) {
    const batch = plan.annotationMetadataUpdates.slice(i, i + BATCH_SIZE);
    const ids = batch.map((item) => item.annotationId);
    const metas = batch.map((item) => JSON.stringify(item.nextMetadata));
    await client.query(
      `UPDATE classics.text_block_annotations a
       SET metadata = u.metadata::jsonb, updated_at = now()
       FROM unnest($1::text[], $2::text[]) AS u(id, metadata)
       WHERE a.id = u.id AND a.annotation_type = 'meaning'`,
      [ids, metas],
    );
  }

  // 3. Insert new 'meaning' rows into classics.text_block_annotations in batches
  for (let i = 0; i < plan.annotationInserts.length; i += BATCH_SIZE) {
    const batch = plan.annotationInserts.slice(i, i + BATCH_SIZE);
    const ids = batch.map((r) => r.id);
    const blockIds = batch.map((r) => r.text_block_id);
    const bodies = batch.map((r) => r.body);
    const metas = batch.map((r) => JSON.stringify(r.metadata));
    await client.query(
      `INSERT INTO classics.text_block_annotations (id, text_block_id, annotation_type, body, metadata)
       SELECT u.id, u.text_block_id, 'meaning', u.body, u.metadata::jsonb
       FROM unnest($1::text[], $2::text[], $3::text[], $4::text[]) AS u(id, text_block_id, body, metadata)
       WHERE NOT EXISTS (
         SELECT 1 FROM classics.text_block_annotations existing
         WHERE existing.text_block_id = u.text_block_id AND existing.annotation_type = 'meaning'
       )`,
      [ids, blockIds, bodies, metas],
    );
  }
}

async function verifyDatabase(client) {
  await assertEditionAndIntegrity(client);

  const secRes = await client.query(
    `SELECT
       count(*)::int AS total_sections,
       count(*) FILTER (WHERE has_text)::int AS text_sections,
       count(*) FILTER (WHERE has_text AND coalesce(btrim(metadata->'reader'->>'narrative'), '') <> '')::int AS published_narratives,
       count(*) FILTER (WHERE has_text AND coalesce(btrim(metadata->'reader'->>'summary'), '') <> '')::int AS published_summaries,
       count(*) FILTER (WHERE has_text AND coalesce(btrim(metadata->'editorialDraft'->>'narrative'), '') <> '')::int AS draft_narratives,
       count(*) FILTER (WHERE has_text AND coalesce(btrim(metadata->'editorialDraft'->>'summary'), '') <> '')::int AS draft_summaries,
       count(*) FILTER (WHERE has_text AND (metadata->'editorialDraft'->>'needsHumanReview')::boolean IS TRUE)::int AS draft_sections_needing_review
     FROM classics.work_sections
     WHERE work_id = $1 AND edition_id = $2`,
    [WORK_ID, EDITION_ID],
  );

  const annRes = await client.query(
    `SELECT
       a.annotation_type,
       count(*)::int AS total_rows,
       count(DISTINCT a.text_block_id)::int AS distinct_blocks,
       count(*) FILTER (WHERE jsonb_typeof(a.metadata->'glossary') = 'array' AND jsonb_array_length(a.metadata->'glossary') > 0)::int AS with_glossary,
       count(*) FILTER (WHERE coalesce(btrim(a.metadata->>'notes'), '') <> '')::int AS with_notes,
       count(*) FILTER (WHERE (a.metadata->>'needsHumanReview')::boolean IS TRUE)::int AS needs_human_review
     FROM classics.text_block_annotations a
     JOIN classics.original_text_blocks b ON b.id = a.text_block_id
     WHERE b.work_id = $1 AND b.edition_id = $2 AND a.annotation_type IN ('meaning', 'meaning_draft')
     GROUP BY a.annotation_type
     ORDER BY a.annotation_type`,
    [WORK_ID, EDITION_ID],
  );

  const blkRes = await client.query(
    `SELECT count(*)::int AS total_blocks FROM classics.original_text_blocks WHERE work_id = $1 AND edition_id = $2`,
    [WORK_ID, EDITION_ID],
  );

  const sampleOrders = [2, 3, 58, 457, 916, 918];
  const sampleRes = await client.query(
    `SELECT s.global_order, s.full_path, s.title,
       coalesce(length(btrim(s.metadata->'reader'->>'narrative')), 0)::int AS reader_narrative_len,
       coalesce(length(btrim(s.metadata->'reader'->>'summary')), 0)::int AS reader_summary_len,
       (SELECT count(*)::int FROM classics.original_text_blocks b WHERE b.section_id = s.id) AS blocks,
       (SELECT count(*)::int FROM classics.text_block_annotations a JOIN classics.original_text_blocks b ON b.id = a.text_block_id WHERE b.section_id = s.id AND a.annotation_type = 'meaning') AS published_meanings,
       (SELECT count(*)::int FROM classics.text_block_annotations a JOIN classics.original_text_blocks b ON b.id = a.text_block_id WHERE b.section_id = s.id AND a.annotation_type = 'meaning' AND jsonb_typeof(a.metadata->'glossary') = 'array' AND jsonb_array_length(a.metadata->'glossary') > 0) AS published_glossary_blocks
     FROM classics.work_sections s
     WHERE s.work_id = $1 AND s.edition_id = $2 AND s.global_order = ANY($3::int[])
     ORDER BY s.global_order`,
    [WORK_ID, EDITION_ID, sampleOrders],
  );

  const sec = secRes.rows[0];
  const meaningRow = annRes.rows.find((r) => r.annotation_type === "meaning") ?? null;
  const draftRow = annRes.rows.find((r) => r.annotation_type === "meaning_draft") ?? null;
  const totalBlocks = blkRes.rows[0].total_blocks;

  const passed =
    sec.published_narratives === sec.text_sections &&
    sec.published_summaries === sec.text_sections &&
    sec.draft_narratives === sec.text_sections &&
    sec.draft_summaries === sec.text_sections &&
    meaningRow !== null &&
    meaningRow.total_rows === totalBlocks &&
    meaningRow.distinct_blocks === totalBlocks &&
    draftRow !== null &&
    draftRow.total_rows === totalBlocks;

  return {
    passed,
    totalBlocks,
    sections: sec,
    annotations: annRes.rows,
    samples: sampleRes.rows,
  };
}

async function runRollback(client, rollbackFile, apply) {
  const snapshot = JSON.parse(await readFile(rollbackFile, "utf8"));
  if (snapshot.format !== "qafaseh-shahnameh-publish-rollback" || snapshot.version !== 1 || snapshot.editionId !== EDITION_ID) {
    throw new Error("Invalid rollback snapshot format or edition");
  }
  const { sha256, ...payload } = snapshot;
  if (sha256Json(payload) !== sha256) {
    throw new Error("Rollback snapshot checksum mismatch");
  }

  await client.query("BEGIN");
  await client.query("SET LOCAL lock_timeout = '10s'");
  await client.query("LOCK TABLE classics.work_sections, classics.text_block_annotations IN SHARE ROW EXCLUSIVE MODE");

  let deletedAnnotations = 0;
  for (let i = 0; i < snapshot.insertedAnnotationIds.length; i += BATCH_SIZE) {
    const batch = snapshot.insertedAnnotationIds.slice(i, i + BATCH_SIZE);
    const res = await client.query(
      `DELETE FROM classics.text_block_annotations
       WHERE id = ANY($1::text[]) AND annotation_type = 'meaning'`,
      [batch],
    );
    deletedAnnotations += res.rowCount;
  }

  let restoredAnnotationMetadata = 0;
  for (const item of snapshot.previousAnnotationMetadata ?? []) {
    const res = await client.query(
      `UPDATE classics.text_block_annotations
       SET metadata = $2::jsonb, updated_at = now()
       WHERE id = $1 AND annotation_type = 'meaning'`,
      [item.annotationId, JSON.stringify(item.previousMetadata)],
    );
    restoredAnnotationMetadata += res.rowCount;
  }

  let restoredSections = 0;
  for (const item of snapshot.previousSectionReaders) {
    if (item.previousReader === null) {
      const res = await client.query(
        `UPDATE classics.work_sections
         SET metadata = COALESCE(metadata, '{}'::jsonb) - 'reader', updated_at = now()
         WHERE id = $1 AND work_id = $2 AND edition_id = $3`,
        [item.sectionId, WORK_ID, EDITION_ID],
      );
      restoredSections += res.rowCount;
    } else {
      const res = await client.query(
        `UPDATE classics.work_sections
         SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{reader}', $2::jsonb, true), updated_at = now()
         WHERE id = $1 AND work_id = $3 AND edition_id = $4`,
        [item.sectionId, JSON.stringify(item.previousReader), WORK_ID, EDITION_ID],
      );
      restoredSections += res.rowCount;
    }
  }

  await client.query("SET CONSTRAINTS ALL IMMEDIATE");
  await client.query(apply ? "COMMIT" : "ROLLBACK");

  return {
    mode: apply ? "rollback-apply" : "rollback-dry-run",
    batchId: snapshot.batchId,
    expectedDeletedAnnotations: snapshot.insertedAnnotationIds.length,
    deletedAnnotations,
    expectedRestoredAnnotationMetadata: (snapshot.previousAnnotationMetadata ?? []).length,
    restoredAnnotationMetadata,
    expectedRestoredSections: snapshot.previousSectionReaders.length,
    restoredSections,
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      "read-only": { type: "boolean" },
      "dry-run": { type: "boolean" },
      apply: { type: "boolean" },
      verify: { type: "boolean" },
      rollback: { type: "string" },
      "rollback-out": { type: "string" },
    },
  });

  const isRollback = Boolean(values.rollback);
  const modeFlags = [values["read-only"], values["dry-run"], values.apply, values.verify].filter(Boolean).length;
  if (isRollback) {
    if (values["read-only"] || values.verify || [values["dry-run"], values.apply].filter(Boolean).length !== 1) {
      throw new Error("Usage for rollback: --rollback <file> --dry-run | --apply");
    }
  } else if (modeFlags !== 1) {
    throw new Error("Usage: --read-only | --dry-run | --apply [--rollback-out <file>] | --verify | --rollback <file> --dry-run|--apply");
  }

  const isWrite = Boolean(values.apply);
  const { target, client } = createClient(isWrite);
  await client.connect();

  try {
    if (isRollback) {
      const result = await runRollback(client, values.rollback, Boolean(values.apply));
      console.log(JSON.stringify({ target, ...result }, null, 2));
      return;
    }

    if (values.verify) {
      await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const verification = await verifyDatabase(client);
      await client.query("COMMIT");
      console.log(JSON.stringify({ target, mode: "verify", ...verification }, null, 2));
      if (!verification.passed) process.exitCode = 2;
      return;
    }

    const batchId = randomUUID();
    const promotedAt = new Date().toISOString();

    if (values["read-only"]) {
      await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      await assertEditionAndIntegrity(client);
      const plan = await buildPlan(client, batchId, promotedAt);
      await client.query("COMMIT");
      console.log(
        JSON.stringify(
          {
            target,
            mode: "read-only",
            workId: WORK_ID,
            editionId: EDITION_ID,
            sectionStats: plan.sectionStats,
            meaningStats: plan.meaningStats,
            conflicts: plan.conflicts,
          },
          null,
          2,
        ),
      );
      return;
    }

    // --dry-run or --apply
    await client.query("BEGIN");
    await client.query("SET LOCAL lock_timeout = '10s'");
    await client.query("LOCK TABLE classics.work_sections, classics.text_block_annotations IN SHARE ROW EXCLUSIVE MODE");
    await assertEditionAndIntegrity(client);
    const plan = await buildPlan(client, batchId, promotedAt);
    await applyPlan(client, plan);
    await client.query("SET CONSTRAINTS ALL IMMEDIATE");

    const postCheck = await verifyDatabase(client);

    if (values["dry-run"]) {
      await client.query("ROLLBACK");
      console.log(
        JSON.stringify(
          {
            target,
            mode: "dry-run",
            rolledBack: true,
            workId: WORK_ID,
            editionId: EDITION_ID,
            sectionStats: plan.sectionStats,
            meaningStats: plan.meaningStats,
            conflicts: plan.conflicts,
            inTransactionVerify: postCheck,
          },
          null,
          2,
        ),
      );
      if (!postCheck.passed) process.exitCode = 2;
      return;
    }

    // --apply: write rollback snapshot BEFORE committing so we never commit without rollback artifact
    const rollbackPath =
      values["rollback-out"] ||
      path.resolve(process.cwd(), `shahnameh-publish-rollback-${promotedAt.replace(/[:.]/g, "-")}.json`);
    const snapshotPayload = {
      format: "qafaseh-shahnameh-publish-rollback",
      version: 1,
      batchId,
      promotedAt,
      workId: WORK_ID,
      editionId: EDITION_ID,
      insertedAnnotationIds: plan.annotationInserts.map((r) => r.id),
      previousAnnotationMetadata: plan.annotationMetadataUpdates.map((u) => ({
        annotationId: u.annotationId,
        previousMetadata: u.previousMetadata,
      })),
      previousSectionReaders: plan.sectionUpdates.map((u) => ({
        sectionId: u.sectionId,
        previousReader: u.previousReader,
      })),
    };
    const snapshot = { ...snapshotPayload, sha256: sha256Json(snapshotPayload) };
    await mkdir(path.dirname(rollbackPath), { recursive: true });
    await writeFile(rollbackPath, JSON.stringify(snapshot) + "\n", { flag: "wx", mode: 0o600 });

    await client.query("COMMIT");
    console.log(
      JSON.stringify(
        {
          target,
          mode: "apply",
          committed: true,
          batchId,
          rollbackFile: rollbackPath,
          workId: WORK_ID,
          editionId: EDITION_ID,
          sectionStats: plan.sectionStats,
          meaningStats: plan.meaningStats,
          conflicts: plan.conflicts,
          postVerify: postCheck,
        },
        null,
        2,
      ),
    );
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(JSON.stringify({ error: error.message, code: error.code, constraint: error.constraint }));
  process.exitCode = 1;
});
