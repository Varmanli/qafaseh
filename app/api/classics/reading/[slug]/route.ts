import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/roles";
import { pageNumber } from "@/lib/classics/text/normalize";
import { readingEdition } from "@/lib/classics/text/preview";
import { canReadEditorialDraft, readingPassages, workSummary } from "@/lib/classics/text/reading-content";
import { isReadingMode, READER_PAGE_SIZE, type ReaderChunk } from "@/lib/classics/text/reading-mode";
import { editionSection, sectionBlocks, sectionMeaningDetails, sectionReaderContent } from "@/lib/classics/text/store";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const query = new URL(request.url).searchParams;
  const options = { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } };
  const missing = () => new Response(null, { ...options, status: 404 });
  const sectionId = query.get("section");
  const mode = query.get("mode");
  if (process.env.CLASSICS_ENABLED === "false" || !sectionId || sectionId.length > 250 || !isReadingMode(mode)) return missing();

  const edition = await readingEdition(slug, query.get("preview") || undefined);
  if (!edition || edition.id !== query.get("edition")) return missing();
  const section = await editionSection(edition, sectionId);
  if (!section) return missing();
  const draft = query.get("draft") || undefined;
  const includeDrafts = draft !== "0" && (draft === "1" || process.env.NODE_ENV === "development")
    && canReadEditorialDraft(draft, isAdmin(await getCurrentUser()));

  let chunk: ReaderChunk;
  if (mode === "original") {
    const blocks = (await sectionBlocks(edition, section, pageNumber(query.get("page")))).slice(0, READER_PAGE_SIZE);
    if (!blocks.length) return missing();
    const meanings = await sectionMeaningDetails(edition, section, includeDrafts, blocks.map(block => block.id));
    chunk = { blocks, meanings, passages: [], images: readingImages(sectionReaderContent(section), mode), draft: false };
  } else {
    const introduction = query.get("intro") === "1" ? workSummary(slug) : "";
    const copy = await readingPassages(edition, section, mode, includeDrafts, introduction);
    if (!copy.passages.length) return missing();
    chunk = { blocks: [], meanings: [], ...copy };
  }
  return Response.json(chunk, options);
}

function readingImages(reader: ReturnType<typeof sectionReaderContent>, mode: "original" | "narrative" | "summary") {
  const modeImage = reader.imagesByMode[mode];
  return [
    ...(modeImage ? [modeImage] : []),
    ...(reader.banner ? [{ src: reader.banner, caption: reader.bannerCaption }] : []),
    ...reader.illustrations.filter(Boolean).map(src => ({ src })),
  ];
}
