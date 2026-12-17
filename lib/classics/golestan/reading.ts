import type { GolestanSampleStory } from "./sample";
import { normalizeLiteraryText } from "../text/normalize";

export const base = "/classics/works/golestan/sample";
export const fa = (n: number) => n.toLocaleString("fa-IR");
export type Leaf = Pick<GolestanSampleStory, "slug" | "title"> & {
  chapter: number;
  label: string;
};
export type Painting = Pick<
  GolestanSampleStory,
  "image" | "imageAlt" | "imageCaption"
>;
export type Card = Leaf & Painting & { summary: string };
export type Entry = GolestanSampleStory["glossary"][number];

export function searchText(story: GolestanSampleStory) {
  return normalizeLiteraryText(
    [
      story.title,
      story.source.title,
      story.summary,
      ...story.narrative,
      ...story.glossary.flatMap((e) => [e.word, e.meaning]),
      ...story.explanations.map((e) => e.meaning),
      ...story.arabicNotes.map((e) => e.meaning),
      ...story.source.blocks.flatMap((b) => [b.body, b.first, b.second]),
    ].join(" "),
  );
}

// Map normalized matches back to exact spans, including the source's vowel marks.
export function annotate(text: string, glossary: Entry[]) {
  const tokens = [...text.matchAll(/[\p{L}\p{M}\u200c\u200d]+/gu)];
  const keys = tokens.map((t) => normalizeLiteraryText(t[0]));
  const entries = glossary
    .map((entry) => ({ entry, key: normalizeLiteraryText(entry.word) }))
    .filter((e) => e.key)
    .sort((a, b) => b.key.length - a.key.length);
  const parts: { text: string; entry?: Entry }[] = [];
  let cursor = 0;
  for (let i = 0; i < tokens.length; i++) {
    const start = tokens[i].index!;
    for (const { entry, key } of entries) {
      if (!key.startsWith(keys[i])) continue;
      let j = i,
        value = keys[i];
      while (
        value.length < key.length &&
        j + 1 < tokens.length &&
        !text
          .slice(tokens[j].index! + tokens[j][0].length, tokens[j + 1].index)
          .trim()
      ) {
        value += keys[++j];
      }
      if (value !== key) continue;
      const end = tokens[j].index! + tokens[j][0].length;
      if (cursor < start) parts.push({ text: text.slice(cursor, start) });
      parts.push({ text: text.slice(start, end), entry });
      cursor = end;
      i = j;
      break;
    }
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor) });
  return parts;
}
