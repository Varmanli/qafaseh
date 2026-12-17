import { sanitizeRichTextHtml } from "@/lib/content/rich-text";

export type ArticleHeading = { id: string; text: string; level: 2 | 3 };

function plainText(value: string) {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function headingId(text: string, index: number) {
  const normalized = text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return `section-${normalized || "heading"}-${index + 1}`;
}

export function countArticleWords(html: string): number {
  const text = plainText(html);
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Returns stable H2/H3 anchors without changing persisted HTML.
 * Supports heading tags both with and without existing HTML attributes.
 */
export function prepareArticleContent(content: string): {
  html: string;
  headings: ArticleHeading[];
  wordCount: number;
} {
  const sanitized = sanitizeRichTextHtml(content);
  const headings: ArticleHeading[] = [];
  const html = sanitized.replace(
    /<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi,
    (full, rawLevel: string, rawAttrs: string | undefined, inner: string) => {
      const text = plainText(inner);
      if (!text) return full;
      const level = Number(rawLevel) as 2 | 3;
      const attrs = rawAttrs ?? "";
      const existingIdMatch = /\bid=["']([^"']+)["']/i.exec(attrs);
      const id = existingIdMatch?.[1] || headingId(text, headings.length);
      headings.push({ id, text, level });
      if (existingIdMatch) {
        return `<h${level}${attrs}>${inner}</h${level}>`;
      }
      return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
    },
  );
  return { html, headings, wordCount: countArticleWords(sanitized) };
}
