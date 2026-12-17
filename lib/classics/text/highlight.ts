import { normalizeLiteraryText } from "./normalize";

/** Locate the normalized match while leaving displayed source text untouched. */
export function literaryMatch(text: string, query: string) {
  const key = normalizeLiteraryText(query.trim());
  if (!key) return { before: text, match: "", after: "" };
  let normalized = "", offset = 0;
  const ranges: { start: number; end: number }[] = [];
  for (const character of text) {
    const value = normalizeLiteraryText(character);
    normalized += value;
    for (let index = 0; index < value.length; index++) ranges.push({ start: offset, end: offset + character.length });
    offset += character.length;
  }
  const index = normalized.indexOf(key);
  if (index < 0) return { before: text, match: "", after: "" };
  const start = ranges[index].start, end = ranges[index + key.length - 1].end;
  return { before: text.slice(0, start), match: text.slice(start, end), after: text.slice(end) };
}
