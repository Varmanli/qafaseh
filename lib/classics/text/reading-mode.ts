import type { TextBlock, VerseMeaningDetail } from "./store";

export const READER_PAGE_SIZE = 200;
export const READING_MODES = {
  original: "متن اصلی",
  narrative: "روایت روان",
  summary: "خلاصه",
} as const;

export type ReadingMode = keyof typeof READING_MODES;
export type ReaderSection = {
  id: string;
  parentId: string | null;
  href: string;
  title: string;
  blocks: number;
  narrative: boolean;
  summary: boolean;
};
export type ReadingPosition = {
  section: string;
  page: number;
  mode: ReadingMode;
  block?: string;
  offset?: number;
  fraction?: number;
};
export type ReaderChunk = {
  blocks: TextBlock[];
  meanings: VerseMeaningDetail[];
  passages: { id: string; html: string; image?: string }[];
  images: { src: string; title?: string; caption?: string }[];
  draft: boolean;
};

export function isReadingMode(value: unknown): value is ReadingMode {
  return value === "original" || value === "narrative" || value === "summary";
}

export function readingPlan(sections: ReaderSection[], mode: ReadingMode) {
  let units = 0;
  const chunks = sections.flatMap(section => {
    const count = mode === "original" ? section.blocks : Number(section[mode]);
    const pageSize = mode === "original" ? READER_PAGE_SIZE : 1;
    return Array.from({ length: Math.ceil(count / pageSize) }, (_, index) => {
      const length = Math.min(pageSize, count - index * pageSize);
      const chunk = { section, page: index + 1, start: units, length };
      units += length;
      return chunk;
    });
  });
  return { chunks, units };
}

export function readingHref(section: ReaderSection, position: ReadingPosition) {
  const [path, search] = section.href.split("?");
  const query = new URLSearchParams(search);
  if (position.page > 1) query.set("page", String(position.page));
  query.set("reading", position.mode);
  return `${path}?${query}${position.block ? `#${encodeURIComponent(position.block)}` : ""}`;
}
