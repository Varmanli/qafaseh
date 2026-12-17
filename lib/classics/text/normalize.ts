/** Search-only normalization; never apply to stored source text. */
export function normalizeLiteraryText(text: string): string {
  return text.normalize("NFKC").replace(/[يى]/g, "ی").replace(/ك/g, "ک")
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "")
    // A compact search key matches joined, spaced, and half-spaced spellings alike.
    .replace(/[\s\u200c\u200d\u200e\u200f\ufeff]/gu, "");
}

export function pageNumber(value: unknown): number {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? Math.min(n, 10000) : 1;
}
