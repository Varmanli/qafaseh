import { pool } from "@/db";
import { getWorkBySlug } from "@/lib/classics/catalog";
import { markdownToRichTextHtml } from "@/lib/content/markdown";
import { sanitizeRichTextHtml } from "@/lib/content/rich-text";
import { resolveClassicsReaderImage } from "../ferdowsi/image-fallback";
import { editionBlockCounts, sectionEditorialDraft, sectionHref, sectionReaderContent, type Edition, type Section, type SectionAvailability } from "./store";
import type { ReaderChunk } from "./reading-mode";

export function canReadEditorialDraft(draft: string | undefined, canEdit: boolean) {
  return canEdit && (draft === "1" || (process.env.NODE_ENV === "development" && draft !== "0"));
}

async function linkedStoryAvailability(edition: Edition, slugs: string[]) {
  if (!slugs.length) return new Map<string, { narrative: boolean; summary: boolean }>();
  const { rows } = await pool.query<{ slug: string; narrative: boolean; summary: boolean }>(
    `SELECT s.slug,
       (btrim(s.content) <> '' OR EXISTS (
         SELECT 1 FROM classics.story_sections p WHERE p.story_id=s.id AND btrim(p.content) <> ''
       )) AS narrative,
       (btrim(s.summary) <> '' OR btrim(s.short_description) <> '') AS summary
     FROM classics.stories s JOIN classics.work_editions e ON e.work_id=s.work_id
     WHERE e.id=$1 AND s.status='published' AND s.slug=ANY($2::text[])`,
    [edition.id, slugs],
  );
  return new Map(rows.map(row => [row.slug, row]));
}

function sectionCopy(section: Section, includeDrafts: boolean) {
  const reader = sectionReaderContent(section);
  const draft = includeDrafts ? sectionEditorialDraft(section) : null;
  return {
    reader,
    draft,
    narrative: draft?.narrative.trim() || reader.narrative.trim(),
    summary: draft?.summary.trim() || reader.summary?.trim(),
  };
}

export async function readingSections(edition: Edition, sections: SectionAvailability[], slug: string, preview: string | undefined, draft: string | undefined) {
  const storySlugs = [...new Set(sections.flatMap(({ story_slug }) => story_slug ? [story_slug] : []))];
  const [counts, stories] = await Promise.all([
    editionBlockCounts(edition),
    linkedStoryAvailability(edition, storySlugs),
  ]);
  return sections.map((section, index) => {
    const story = section.story_slug ? stories.get(section.story_slug) : undefined;
    const href = sectionHref(slug, section.full_path, preview);
    return {
      id: section.id,
      parentId: section.parent_id,
      href: draft === "1" || draft === "0" ? `${href}${preview ? "&" : "?"}draft=${draft}` : href,
      title: section.title,
      blocks: counts.get(section.id) ?? 0,
      narrative: Boolean(section.narrative || story?.narrative),
      summary: Boolean(section.summary || story?.summary || (index === 0 && workSummary(slug))),
    };
  });
}

export function workSummary(slug: string) {
  return getWorkBySlug(slug)?.shortDescription.trim() ?? "";
}

export async function readingPassages(
  edition: Edition, section: Section, mode: "narrative" | "summary", includeDrafts: boolean, introduction: string,
): Promise<Pick<ReaderChunk, "passages" | "images" | "draft">> {
  const { reader, draft, narrative, summary } = sectionCopy(section, includeDrafts);
  const passages: ReaderChunk["passages"] = [];
  const add = (id: string, value: string, storedHtml = false, image?: string) => {
    if (!value.trim()) return;
    const html = storedHtml && /^\s*<[a-z]/i.test(value) ? sanitizeRichTextHtml(value) : markdownToRichTextHtml(value);
    if (html.trim()) passages.push({ id, html, image });
  };
  if (mode === "summary") add("work-summary", introduction);
  const value = mode === "narrative" ? narrative : summary;
  if (value) add(mode, value);
  if (!value && reader.storySlug) {
    const { rows: [story] } = await pool.query<{ id: string; content: string; summary: string; short_description: string }>(
      `SELECT s.id,s.content,s.summary,s.short_description FROM classics.stories s
       JOIN classics.work_editions e ON e.work_id=s.work_id WHERE e.id=$1 AND s.slug=$2 AND s.status='published'`,
      [edition.id, reader.storySlug],
    );
    if (story && mode === "summary") add("story-summary", story.summary.trim() || story.short_description, true);
    if (story && mode === "narrative") {
      add("story", story.content, true);
      const { rows } = await pool.query<{ id: string; title: string; content: string; image: string | null }>(
        `SELECT p.id,p.title,p.content,p.image FROM classics.story_sections p
         JOIN classics.stories s ON s.id=p.story_id WHERE s.id=$1 AND s.status='published' ORDER BY p."order",p.id`,
        [story.id],
      );
      for (const part of rows) {
        if (!part.content.trim()) continue;
        const safeImage = part.image && /^(?:https:\/\/|\/(?!\/))[^\\\s]+$/i.test(part.image) ? resolveClassicsReaderImage(part.image) : undefined;
        if (part.title) add(`${part.id}-title`, `## ${part.title.replace(/\s+/g, " ")}`);
        add(part.id, part.content, true, safeImage);
      }
    }
  }
  const modeImage = reader.imagesByMode[mode];
  const images = [
    ...(modeImage ? [modeImage] : []),
    ...(reader.banner ? [{ src: reader.banner, caption: reader.bannerCaption }] : []),
    ...reader.illustrations.filter(Boolean).map(src => ({ src })),
  ];
  return { passages, images, draft: Boolean(draft?.[mode]?.trim()) };
}
