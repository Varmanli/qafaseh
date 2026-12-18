import { sectionContentSchema } from "./section-content";
import sectionBannerManifest from "./section-banners.json";
import sectionBannerCaptions from "./section-banner-captions.json";
import shahnameh from "./shahnameh-narratives.json";
import { resolveClassicsReaderImage } from "../ferdowsi/image-fallback";
import { isWorkSlugVisible } from "../catalog/visibility";
import { pool } from "@/db";
import { normalizeLiteraryText, pageNumber } from "./normalize";
import { READER_PAGE_SIZE } from "./reading-mode";

export type Edition = { id: string; title: string; editor: string | null; source_url: string | null;
  source_revision: string | null; attribution: string | null; license: string | null;
  section_count: number; block_count: number; couplet_count: number; hemistich_count: number };
export type SectionHeading = { id: string; parent_id: string | null; full_path: string; title: string; global_order: number; has_text: boolean };
export type Section = SectionHeading & { metadata: { reader?: unknown; editorialDraft?: unknown } };
export type SectionAvailability = SectionHeading & { story_slug: string | null; narrative: boolean; summary: boolean };
export type GlossaryItem = { word: string; meaning: string };
export type EditorialSource = { title: string; url?: string };
export type EditorialDraft = {
  status: string;
  summary: string;
  narrative: string;
  sources: EditorialSource[];
  needsHumanReview: boolean;
  reviewNotes: string[];
};
export type VerseMeaningDetail = {
  text_block_id: string;
  body: string;
  glossary: GlossaryItem[];
  notes: string;
  isDraft: boolean;
  needsHumanReview: boolean;
  reviewNote: string;
};
export type TextBlock = { id: string; block_kind: string; sort_order: number; verse_number: number | null;
  hemistich_first: string | null; hemistich_second: string | null; body: string | null; hemistich_position: string | null };
const draftAccess = new WeakSet<Edition>();
/** Called only after the existing server admin gate in preview.ts. */
export function authorizeDraftEdition(edition: Edition): Edition { draftAccess.add(edition); return edition; }
const visibility = `EXISTS (SELECT 1 FROM classics.work_editions e JOIN classics.literary_works w ON w.id=e.work_id WHERE e.id=$1 AND ($2::boolean OR (e.publication_status='published' AND e.verification_status='verified' AND w.publication_status='published')))`;
export const publicEditionPredicate = "e.publication_status='published' AND e.verification_status='verified' AND w.publication_status='published'";
export async function publicEdition(slug: string): Promise<Edition | null> {
  if (!/^[a-z0-9-]{1,160}$/.test(slug)) return null;
  if (!isWorkSlugVisible(slug)) return null;
  try {
    const { rows } = await pool.query<Edition>(`SELECT e.* FROM classics.work_editions e JOIN classics.literary_works w ON w.id=e.work_id WHERE w.slug=$1 AND ${publicEditionPredicate} ORDER BY e.is_default DESC,e.id LIMIT 1`, [slug]);
    return rows[0] ?? null;
  } catch (error) {
    // Phase 1/2 installations may not have the additive text migration yet.
    if ((error as { code?: string }).code === "42P01" || (error as { code?: string }).code === "42703") return null;
    throw error;
  }
}
export async function editionSections(edition: Edition): Promise<Section[]> {
  return (await pool.query<Section>(`SELECT id,parent_id,full_path,title,global_order,has_text,
    jsonb_build_object('reader',metadata->'reader') AS metadata
    FROM classics.work_sections WHERE edition_id=$1 AND ${visibility} ORDER BY global_order,id`, [edition.id, draftAccess.has(edition)])).rows;
}

// Only the approved text snapshot is public. Later editorial drafts stay private.
const publishedNarratives: Record<string, string> = shahnameh.narratives;

export async function editionSectionAvailability(edition: Edition, includeDrafts: boolean) {
  const { rows } = await pool.query<SectionAvailability>(
    `SELECT id,parent_id,full_path,title,global_order,has_text,metadata->'reader'->>'storySlug' AS story_slug,
       ((metadata->'reader'->>'narrative' ~ '[^[:space:]]') IS TRUE
         OR ($3::boolean AND (metadata->'editorialDraft'->>'narrative' ~ '[^[:space:]]') IS TRUE)) AS narrative,
       ((metadata->'reader'->>'summary' ~ '[^[:space:]]') IS TRUE
         OR ($3::boolean AND (metadata->'editorialDraft'->>'summary' ~ '[^[:space:]]') IS TRUE)) AS summary
     FROM classics.work_sections WHERE edition_id=$1 AND ${visibility} ORDER BY global_order,id`,
    [edition.id, draftAccess.has(edition), includeDrafts],
  );
  if (edition.id === shahnameh.editionId) {
    for (const section of rows) {
      if (section.has_text && Object.hasOwn(publishedNarratives, section.id)) section.narrative = true;
    }
  }
  return rows;
}
export async function editionBlockCounts(edition: Edition) {
  const { rows } = await pool.query<{ section_id: string; count: number }>(
    `SELECT section_id,count(*)::int AS count FROM classics.original_text_blocks WHERE edition_id=$1 AND ${visibility} GROUP BY section_id`,
    [edition.id, draftAccess.has(edition)],
  );
  return new Map(rows.map(row => [row.section_id, row.count]));
}
export async function editionSection(edition: Edition, sectionId: string) {
  const { rows } = await pool.query<Section>(
    `SELECT id,parent_id,full_path,title,global_order,has_text,metadata FROM classics.work_sections WHERE edition_id=$1 AND ${visibility} AND id=$3`,
    [edition.id, draftAccess.has(edition), sectionId],
  );
  return rows[0];
}
export async function sectionBlocks(edition: Edition, section: Section, page: number) {
  return (await pool.query<TextBlock>(`SELECT id,block_kind,sort_order,verse_number,hemistich_first,hemistich_second,body,hemistich_position FROM classics.original_text_blocks WHERE edition_id=$1 AND section_id=$3 AND ${visibility} ORDER BY sort_order,id LIMIT ${READER_PAGE_SIZE + 1} OFFSET $4`, [edition.id, draftAccess.has(edition), section.id, (pageNumber(page) - 1) * READER_PAGE_SIZE])).rows;
}
export async function searchOriginal(edition: Edition, query: string, page: number) {
  const normalized = normalizeLiteraryText(query.slice(0, 200));
  if (normalized.length < 3) return [];
  const escaped = normalized.replace(/[\\%_]/g, "\\$&");
  return (await pool.query<TextBlock & { full_path: string; title: string; result_page: number }>(`SELECT b.id,b.block_kind,b.sort_order,b.verse_number,b.hemistich_first,b.hemistich_second,b.body,s.full_path,s.title,
    (SELECT (count(*)/200)::int+1 FROM classics.original_text_blocks p WHERE p.section_id=b.section_id AND (p.sort_order,p.id)<(b.sort_order,b.id)) AS result_page
    FROM classics.original_text_blocks b JOIN classics.work_sections s ON s.id=b.section_id AND s.edition_id=b.edition_id WHERE b.edition_id=$1 AND ${visibility} AND b.normalized_text LIKE $3 ESCAPE '\\' ORDER BY s.global_order,b.sort_order,b.id LIMIT 21 OFFSET $4`, [edition.id, draftAccess.has(edition), `%${escaped}%`, (Math.min(pageNumber(page), 500) - 1) * 20])).rows;
}
export function sectionHref(slug: string, path: string, preview?: string) {
  return `/classics/works/${encodeURIComponent(slug)}/read/${path.split("/").map(encodeURIComponent).join("/")}${preview ? `?preview=${encodeURIComponent(preview)}` : ""}`;
}

export function sectionReaderContent(section: Section) {
  const content = sectionContentSchema.parse(section.metadata?.reader ?? {});
  const published = section.has_text && publishedNarratives[section.id];
  if (published && (!content.narrative.trim() || shahnameh.supersededReaderRevisions.includes(content.revision ?? ""))) {
    content.narrative = published;
  }
  const banner = (sectionBannerManifest.sections as Record<string, string>)[section.id];
  const caption = (sectionBannerCaptions.captions as Record<string, string>)[section.id];
  const usesLegacySectionArtwork = content.banner.startsWith("/classics/artwork/section-banners/");
  const resolvedBanner = !banner || (content.banner && !usesLegacySectionArtwork) ? content.banner : banner;
  return {
    ...content,
    banner: resolveClassicsReaderImage(resolvedBanner),
    illustrations: content.illustrations.map(resolveClassicsReaderImage),
    imagesByMode: {
      original: content.imagesByMode.original && { ...content.imagesByMode.original, src: resolveClassicsReaderImage(content.imagesByMode.original.src) },
      narrative: content.imagesByMode.narrative && { ...content.imagesByMode.narrative, src: resolveClassicsReaderImage(content.imagesByMode.narrative.src) },
      summary: content.imagesByMode.summary && { ...content.imagesByMode.summary, src: resolveClassicsReaderImage(content.imagesByMode.summary.src) },
    },
    ...(content.bannerCaption ? {} : resolvedBanner === banner && caption ? { bannerCaption: caption } : {}),
  };
}
export function sectionEditorialDraft(section: Section): EditorialDraft | null {
  const raw = section.metadata?.editorialDraft;
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const narrative = typeof obj.narrative === "string" ? obj.narrative : "";
  const summary = typeof obj.summary === "string" ? obj.summary : "";
  if (!narrative && !summary) return null;
  const sources = Array.isArray(obj.sources)
    ? obj.sources.filter((s): s is EditorialSource => Boolean(s && typeof s === "object" && typeof (s as Record<string, unknown>).title === "string"))
    : [];
  const reviewNotes = Array.isArray(obj.reviewNotes)
    ? obj.reviewNotes.filter((n): n is string => typeof n === "string")
    : [];
  return {
    status: typeof obj.status === "string" ? obj.status : "draft",
    summary,
    narrative,
    sources,
    needsHumanReview: Boolean(obj.needsHumanReview),
    reviewNotes,
  };
}
export async function sectionMeanings(edition: Edition, section: Section) {
  return (await pool.query<{text_block_id: string; body: string}>(`SELECT a.text_block_id,a.body FROM classics.text_block_annotations a JOIN classics.original_text_blocks b ON b.id=a.text_block_id WHERE b.edition_id=$1 AND ${visibility} AND b.section_id=$3 AND a.annotation_type='meaning' ORDER BY a.updated_at,a.id`, [edition.id,draftAccess.has(edition),section.id])).rows;
}
export async function sectionMeaningDetails(edition: Edition, section: Section, includeDrafts = false, blockIds?: string[]): Promise<VerseMeaningDetail[]> {
  const types = includeDrafts ? ["meaning", "meaning_draft"] : ["meaning"];
  const rows = (await pool.query<{ text_block_id: string; annotation_type: string; body: string; metadata: Record<string, unknown> | null }>(
    `SELECT a.text_block_id, a.annotation_type, a.body, a.metadata
     FROM classics.text_block_annotations a
     JOIN classics.original_text_blocks b ON b.id=a.text_block_id
     WHERE b.edition_id=$1 AND ${visibility} AND b.section_id=$3 AND a.annotation_type=ANY($4::text[])
       AND ($5::text[] IS NULL OR a.text_block_id=ANY($5::text[]))
     ORDER BY a.updated_at, a.id`,
    [edition.id, draftAccess.has(edition), section.id, types, blockIds ?? null],
  )).rows;
  const byBlock = new Map<string, VerseMeaningDetail>();
  for (const row of rows) {
    const isDraft = row.annotation_type === "meaning_draft";
    if (!isDraft && byBlock.has(row.text_block_id) && byBlock.get(row.text_block_id)?.isDraft) continue;
    const meta = row.metadata && typeof row.metadata === "object" ? row.metadata : {};
    const glossary = Array.isArray(meta.glossary)
      ? meta.glossary.filter((g): g is GlossaryItem => Boolean(g && typeof g === "object" && typeof (g as Record<string, unknown>).word === "string" && typeof (g as Record<string, unknown>).meaning === "string"))
      : [];
    byBlock.set(row.text_block_id, {
      text_block_id: row.text_block_id,
      body: row.body,
      glossary,
      notes: typeof meta.notes === "string" ? meta.notes : "",
      isDraft,
      needsHumanReview: Boolean(meta.needsHumanReview),
      reviewNote: typeof meta.reviewNote === "string" ? meta.reviewNote : "",
    });
  }
  return Array.from(byBlock.values());
}
