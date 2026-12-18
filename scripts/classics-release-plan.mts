import { fileURLToPath } from "node:url";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { GOLESTAN_READING_ORDER } from "../lib/classics/golestan/sample";
import { CLASSICAL_WORKS } from "../lib/classics/catalog/works";
import { getStoneBookCoverSrc } from "../lib/classics/artwork/book-covers";
import { HOMEPAGE_ARTWORK } from "../lib/classics/artwork/homepage";
import { AUTHOR_ARTWORK, CATEGORY_ARTWORK, HERO_ARTWORK, WORK_BANNER_ARTWORK } from "../lib/classics/artwork/registry";
import banners from "../lib/classics/text/section-banners.json";
import captions from "../lib/classics/text/section-banner-captions.json";
import { CLASSICS_IMAGE_FALLBACK, resolveClassicsImage } from "../lib/classics/ferdowsi/image-fallback";

const [directory, output] = process.argv.slice(2);
if (!directory || !output) throw new Error("Usage: <directory containing work bundles> <new plan.json>");
const bundles = ["shahnameh", "golestan"].map(work => join(directory, work + ".json"));
const references: Record<string, string> = {};
for (const story of GOLESTAN_READING_ORDER) references[story.image] = "golestan/" + story.source.sourceId;
for (const [id, banner] of Object.entries(banners.sections)) references[banner] = "shahnameh/" + id;
for (const [category, art] of Object.entries(CATEGORY_ARTWORK)) {
  if (art.src) references[art.src] = "classics/category/" + category;
  references[`/classics/artwork/worlds/${category}.webp`] = "classics/world/" + category;
}
for (const artwork of [HOMEPAGE_ARTWORK, AUTHOR_ARTWORK, HERO_ARTWORK, WORK_BANNER_ARTWORK]) {
  for (const [name, entry] of Object.entries(artwork)) if (entry.src) references[entry.src] = "classics/artwork/" + name;
}
for (const work of CLASSICAL_WORKS) references[getStoneBookCoverSrc(work.slug)] = "classics/cover/" + work.slug;
for (const chapter of Array.from({ length: 8 }, (_, i) => i + 1)) {
  references[`/classics/artwork/golestan-chapters/quiet/bab-${chapter}.webp`] = "golestan/chapter/" + chapter;
}
for (const chapter of ["dibache", "pishdadian", "kayanian", "historical"]) {
  references[`/classics/artwork/shahnameh-chapters/${chapter}.webp`] = "shahnameh/chapter/" + chapter;
}
for (const asset of ["stone-relief.webp", "stone-relief-bump.webp", "shahnameh-manuscript.webp", "banner-crimson.webp", "court.glb", "strata.glb"]) {
  references["/classics/shahnameh-hero/" + asset] = "shahnameh/3d-hero";
}

const sourceFiles = [
  "app/classics/categories/page.tsx", "app/classics/authors/[slug]/page.tsx",
  "app/classics/works/shahnameh/stories/page.tsx", "components/classics/ReaderWelcome.tsx",
];
for (const source of sourceFiles) await readFile(fileURLToPath(new URL("../" + source, import.meta.url)));
const [shahnameh, golestan] = await Promise.all(bundles.map(async path => JSON.parse(await readFile(path, "utf8"))));
const fallbackPaths = new Set<string>();
for (const table of ["characters", "stories", "story_sections", "story_scenes"]) {
  for (const row of shahnameh.tables[table]) {
    for (const match of JSON.stringify(row).matchAll(/\/uploads\/[0-9A-Za-z._/-]+/g)) {
      if (resolveClassicsImage(match[0]) === CLASSICS_IMAGE_FALLBACK) fallbackPaths.add(match[0].slice(1));
    }
  }
}
references[CLASSICS_IMAGE_FALLBACK] = "shahnameh/known-legacy-image-fallback";
for (const asset of ["logo.png", "logo-dark.png", "button/character-v2.png", "button/story.png"]) {
  references["/classics/ferdowsi-assets/" + asset] = "shahnameh/legacy-navigation";
}
const plan = {
  bundles, references, sources: sourceFiles,
  legacyHosts: ["shahname.s3.ir-thr-at1.arvanstorage.ir"],
  fallbackPaths: [...fallbackPaths],
  uploadSourceRoot: join(directory, "legacy-media"),
  inventoryRoots: ["classics/artwork", "classics/shahnameh-hero", "classics/ferdowsi-assets"],
};
await writeFile(output, JSON.stringify(plan, null, 2) + "\n", { flag: "wx" });

const bySourceId = new Map(golestan.tables.work_sections.filter((row: { has_text: boolean }) => row.has_text).map((row: {source_id: string}) => [row.source_id, row]));
function stable(value: unknown): string {
  return JSON.stringify(value, (_key, entry) => {
    if (!entry || Array.isArray(entry) || typeof entry !== "object") return entry;
    return Object.fromEntries(Object.entries(entry).sort(([left], [right]) => left.localeCompare(right)));
  });
}
type Block = { section_id: string; source_id: string; block_kind: string; body: string; hemistich_first: string; hemistich_second: string };
const blocks = Map.groupBy(golestan.tables.original_text_blocks as Block[], block => block.section_id);
const mismatched = [];
const metadataDifferences = [];
for (const story of GOLESTAN_READING_ORDER) {
  const section = bySourceId.get(story.source.sourceId) as { id: string; metadata: { golestanEditorialDraft?: Record<string, unknown> } } | undefined;
  const actual = new Map((section ? blocks.get(section.id) ?? [] : []).map(block => [block.source_id, block]));
  if (actual.size !== story.source.blocks.length || story.source.blocks.some(block => {
    const row = actual.get(block.sourceId);
    return !row || row.block_kind !== block.kind || (row.body ?? undefined) !== block.body ||
      (row.hemistich_first ?? undefined) !== block.first || (row.hemistich_second ?? undefined) !== block.second;
  })) mismatched.push(story.slug);
  const stored = section?.metadata.golestanEditorialDraft;
  const differingFields = (["title", "summary", "narrative", "image", "imageAlt", "imageCaption", "glossary", "explanations", "arabicNotes"] as const)
    .filter(key => stable(stored?.[key]) !== stable(story[key]));
  if (differingFields.length) metadataDifferences.push({ slug: story.slug, fields: differingFields });
}

function total(key: "narrative" | "glossary" | "explanations" | "arabicNotes") {
  return GOLESTAN_READING_ORDER.reduce((sum, story) => sum + story[key].length, 0);
}
const annotationStats: Record<string, { entries: number; glossary: number; notes: number; humanReview: number }> = {};
for (const annotation of shahnameh.tables.text_block_annotations) {
  const stats = annotationStats[annotation.annotation_type] ??= { entries: 0, glossary: 0, notes: 0, humanReview: 0 };
  stats.entries++;
  stats.glossary += Array.isArray(annotation.metadata.glossary) ? annotation.metadata.glossary.length : 0;
  stats.notes += annotation.metadata.notes ? 1 : 0;
  stats.humanReview += annotation.metadata.needsHumanReview ? 1 : 0;
}
console.log(JSON.stringify({
  shahnameh: { bannerCount: Object.keys(banners.sections).length, bannerCaptionCount: Object.keys(captions.captions).length, annotationStats },
  golestan: { readingSections: GOLESTAN_READING_ORDER.length, dbReadingSections: bySourceId.size, narrative: total("narrative"),
    glossary: total("glossary"), explanations: total("explanations"), arabicNotes: total("arabicNotes"), mismatched, metadataDifferences },
}));
if (mismatched.length || bySourceId.size !== GOLESTAN_READING_ORDER.length) process.exitCode = 1;
