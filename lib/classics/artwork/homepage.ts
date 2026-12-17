import type { LiteraryCategorySlug } from "@/lib/classics/catalog";

/** Separate Phase 6.1 artwork family. AI-generated artistic interpretations, not historical likenesses.
 * Source prompt and provenance: public/classics/artwork/sculpture/PROVENANCE.md.
 * Existing illustrated assets are intentionally preserved.
 */
const sculpture = (slug: string, alt: string) => ({ src: `/classics/artwork/sculpture/${slug}.webp`, alt });
export const HOMEPAGE_ARTWORK: Record<string, { src: string; alt: string }> = {
  hero: sculpture("hero-ferdowsi", "برداشت هنری از تندیس سنگی فردوسی، با نگاه رو به بالا"),
  ferdowsi: sculpture("ferdowsi", "برداشت هنری از تندیس سنگی فردوسی، با نگاه رو به بالا"),
  saadi: sculpture("saadi", "برداشت هنری از چهرهٔ سعدی در قالب تندیس سنگی"),
  molana: sculpture("molana", "برداشت هنری از تندیس مولانا با کلاه بلند درویشی"),
  hafez: sculpture("hafez", "برداشت هنری از چهرهٔ حافظ در قالب تندیس سنگی"),
  attar: sculpture("attar", "برداشت هنری از چهرهٔ عطار در قالب تندیس سنگی"),
  nezami: sculpture("nezami", "برداشت هنری از چهرهٔ نظامی در قالب تندیس سنگی"),
  khayyam: sculpture("khayyam", "برداشت هنری از تندیس خیام در حال اندیشیدن"),
  "asadi-tusi": sculpture("asadi-tusi-scholar", "برداشت هنری از چهرهٔ اسدی توسی در قالب تندیس سنگی"),
  architecture: sculpture("architecture", "ترکیب هنری دروازه و بقایای معماری سنگی ایران باستان؛ اشاره‌ای فرهنگی، نه بازنمایی مکان شاهنامه"),
};

/**
 * Shared monochrome limestone artwork mapping for the eight literary categories.
 * Reuses the verified Phase 6.1 transparent WebP sculpture family.
 */
export const CATEGORY_SCULPTURE_ARTWORK: Record<
  LiteraryCategorySlug,
  { src: string; alt: string; isPortrait: boolean; isWide?: boolean }
> = {
  "epic-mythology": {
    ...HOMEPAGE_ARTWORK.hero,
    isPortrait: true,
  },
  mysticism: {
    ...HOMEPAGE_ARTWORK.attar,
    isPortrait: true,
  },
  "wisdom-ethics": {
    ...HOMEPAGE_ARTWORK.saadi,
    isPortrait: true,
  },
  romance: {
    ...HOMEPAGE_ARTWORK.nezami,
    isPortrait: true,
  },
  poetry: {
    ...HOMEPAGE_ARTWORK.hafez,
    isPortrait: true,
  },
  "history-travel": {
    ...HOMEPAGE_ARTWORK.architecture,
    isPortrait: false,
    isWide: true,
  },
  "tales-legends": {
    src: HOMEPAGE_ARTWORK["asadi-tusi"].src,
    alt: "برداشت هنری از تندیس سنگی داستان‌سرا و سخنور کهن ایرانی",
    isPortrait: true,
  },
  "philosophy-politics": {
    ...HOMEPAGE_ARTWORK.khayyam,
    isPortrait: true,
  },
};


