import type { GolestanSampleStory } from "./sample";

const EDITION_ID = "golestan-ganjoor-d275703c5b53";

export async function isGolestanReaderAvailable(): Promise<boolean> {
  if (process.env.CLASSICS_ENABLED === "false") return false;
  if (process.env.NODE_ENV === "development") return true;
  if (process.env.CLASSICS_GOLESTAN_EDITORIAL_PUBLIC !== "true") return false;
  const { publicEdition } = await import("../text/store");
  return (await publicEdition("golestan"))?.id === EDITION_ID;
}

/** Read the local draft attached to the pinned original section. */
export async function loadGolestanLocalEditorial(story: GolestanSampleStory): Promise<GolestanSampleStory> {
  const target = new URL(process.env.DATABASE_URL ?? "http://unavailable");
  if (process.env.NODE_ENV !== "development" || target.hostname !== "localhost" ||
    target.port !== "5432" || target.pathname !== "/qafaseh") return story;
  const { pool } = await import("@/db");
  const { rows } = await pool.query(
    `SELECT metadata->'golestanEditorialDraft' AS draft FROM classics.work_sections
     WHERE work_id=$1 AND edition_id=$2 AND source_id=$3`,
    ["golestan", EDITION_ID, story.source.sourceId],
  );
  const draft = rows[0]?.draft;
  if (!draft || draft.sourceId !== story.source.sourceId || draft.slug !== story.slug) {
    throw Error("Local Golestan editorial draft is missing or mismatched");
  }
  const { title, summary, narrative, image, imageAlt, imageCaption, glossary, explanations, arabicNotes } = draft;
  return { ...story, title, summary, narrative, image, imageAlt, imageCaption, glossary, explanations, arabicNotes };
}
