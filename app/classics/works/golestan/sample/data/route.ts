import {
  getGolestanSampleStory,
  GOLESTAN_READING_ORDER,
} from "@/lib/classics/golestan/sample";
import { isGolestanReaderAvailable, loadGolestanLocalEditorial } from "@/lib/classics/golestan/local-editorial";
import { searchText } from "@/lib/classics/golestan/reading";
import { normalizeLiteraryText } from "@/lib/classics/text/normalize";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
};
let index: string[] | undefined;
export async function GET(request: Request) {
  if (!(await isGolestanReaderAvailable()))
    return new Response(null, { status: 404 });
  const params = new URL(request.url).searchParams;
  const term = normalizeLiteraryText((params.get("q") || "").slice(0, 200));
  if (term) {
    index ??= GOLESTAN_READING_ORDER.map(searchText);
    return Response.json(
      index.flatMap((text, i) =>
        text.includes(term) ? [GOLESTAN_READING_ORDER[i].slug] : [],
      ),
      { headers },
    );
  }
  const story = getGolestanSampleStory(params.get("story") || "");
  if (!story) return new Response(null, { status: 404 });
  return Response.json(await loadGolestanLocalEditorial(story), { headers });
}
