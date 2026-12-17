import type { LiteraryCategorySlug } from "@/lib/classics/catalog/types";

export type ArtworkKind =
  | "hero"
  | "category"
  | "author"
  | "cover"
  | "work-banner";

export interface ArtworkEntry {
  id: string;
  kind: ArtworkKind;
  /** Resolved public URL when available on disk */
  src: string | null;
  width: number;
  height: number;
  aspectRatio: string;
  alt: string;
  /** Optional CSS object-position override for non-centered portraits */
  objectPosition?: string;
  /** Responsive sizes attribute for next/image */
  sizes: string;
  attribution: string;
  license: string;
  /** True when the portrait/scene is an artistic literary interpretation rather than a historical artifact */
  isArtisticInterpretation: boolean;
  /** True when final commissioned/generated raster artwork is present */
  isFinalArtwork: boolean;
  /** Destination path for future/commissioned asset replacement */
  plannedPath: string;
  /** Art direction brief for missing or replaceable assets */
  artBrief?: string;
}

export const HERO_ARTWORK: Record<string, ArtworkEntry> = {
  "home-hero": {
    id: "hero-home",
    kind: "hero",
    src: "/classics/artwork/heroes/home-hero.webp",
    width: 1600,
    height: 900,
    aspectRatio: "16/9",
    alt: "نگارهٔ ادبی حیاط و ایوان تاریخی ایرانی در گرگ‌ومیش با نسخهٔ خطی تذهیب‌شده و چشم‌انداز کوهستان و سروها",
    sizes: "100vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (الهام‌گرفته از نگارگری ایرانی)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/heroes/home-hero.webp",
  },
};

export const CATEGORY_ARTWORK: Record<LiteraryCategorySlug, ArtworkEntry> = {
  "epic-mythology": {
    id: "cat-epic-mythology",
    kind: "category",
    src: "/classics/artwork/categories/epic-mythology.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "نگارهٔ پهلوان ایرانی بر فراز کوهستان البرز و پرواز سیمرغ در افق غروب",
    sizes: "(max-width: 1024px) 100vw, 66vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (تالار حماسه و اسطوره)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/categories/epic-mythology.webp",
  },
  mysticism: {
    id: "cat-mysticism",
    kind: "category",
    src: "/classics/artwork/categories/mysticism.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "نگارهٔ پرواز مرغان و هدهد به سوی آسمان پرستاره بر فراز گنبد فیروزه‌ای و حوض باغ ایرانی",
    sizes: "(max-width: 1024px) 100vw, 33vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (تالار عرفان و معنویت)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/categories/mysticism.webp",
  },
  "wisdom-ethics": {
    id: "cat-wisdom-ethics",
    kind: "category",
    src: "/classics/artwork/categories/wisdom-ethics.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "نگارهٔ چهارباغ ایرانی با سروهای بلند، کوشک سنگی و نشست خردمندان با نسخه‌های خطی",
    sizes: "(max-width: 1024px) 100vw, 33vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (تالار حکمت و اخلاق)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/categories/wisdom-ethics.webp",
  },
  romance: {
    id: "cat-romance",
    kind: "category",
    src: "/classics/artwork/categories/romance.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "نگارهٔ باغ مهتابی ایرانی با شکوفه‌های انار و گل‌های سرخ خاموش در کنار جویبار",
    sizes: "(max-width: 1024px) 100vw, 33vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (تالار عشق و عاشقانه‌ها)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/categories/romance.webp",
  },
  poetry: {
    id: "cat-poetry",
    kind: "category",
    src: "/classics/artwork/categories/poetry.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "نگارهٔ بلبل بر شاخهٔ گل سرخ در کنار دوات برنجی، قلم نی و برگه‌های تذهیب‌شده در گرگ‌ومیش شیراز",
    sizes: "(max-width: 1024px) 100vw, 33vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (تالار شعر و غزل)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/categories/poetry.webp",
  },
  "history-travel": {
    id: "cat-history-travel",
    kind: "category",
    src: "/classics/artwork/categories/history-travel.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "نگارهٔ کاروان تاریخی ایرانی در فلات غروب به سوی شهر کهن با گنبدها و بادگیرها",
    sizes: "(max-width: 1024px) 100vw, 33vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (تالار تاریخ و سفرنامه)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/categories/history-travel.webp",
  },
  "tales-legends": {
    id: "cat-tales-legends",
    kind: "category",
    src: "/classics/artwork/categories/tales-legends.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "نگارهٔ کوچه و سرای طاق‌دار شبانه با فانوس‌های کهربایی و هلال ماه در آسمان پرستاره",
    sizes: "(max-width: 1024px) 100vw, 33vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (تالار قصه و افسانه)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/categories/tales-legends.webp",
  },
  "philosophy-politics": {
    id: "cat-philosophy-politics",
    kind: "category",
    src: "/classics/artwork/categories/philosophy-politics.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "نگارهٔ تالار گنبددار دانش و تدبیر با اسطرلاب برنجی، طومارها و نشست اندیشمندان",
    sizes: "(max-width: 1024px) 100vw, 33vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن (تالار اندیشه و سیاست)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/categories/philosophy-politics.webp",
  },
};

export const AUTHOR_ARTWORK: Record<string, ArtworkEntry> = {
  ferdowsi: {
    id: "author-ferdowsi",
    kind: "author",
    src: "/classics/ferdowsi-assets/images/ferdosi-v2.webp",
    width: 720,
    height: 960,
    aspectRatio: "3/4",
    alt: "نگارهٔ هنری حکیم ابوالقاسم فردوسی",
    objectPosition: "12% 18%",
    sizes: "(max-width: 640px) 50vw, 25vw",
    attribution: "مجموعهٔ شاهنامه‌سرا در قفسه کهن (بازآفرینی هنری)",
    license: "Ghafaseh Classical Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/ferdowsi-assets/images/ferdosi-v2.webp",
  },
  saadi: {
    id: "author-saadi",
    kind: "author",
    src: "/classics/artwork/authors/saadi.webp",
    width: 720,
    height: 960,
    aspectRatio: "3/4",
    alt: "نگارهٔ هنری بازآفرینی‌شده با الهام از سعدی شیرازی در باغ شیراز",
    sizes: "(max-width: 640px) 50vw, 25vw",
    attribution: "نگارهٔ هنری اختصاصی قفسه کهن (بازآفرینی غیرعکاسانه)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/authors/saadi.webp",
  },
  attar: {
    id: "author-attar",
    kind: "author",
    src: "/classics/artwork/authors/attar.webp",
    width: 720,
    height: 960,
    aspectRatio: "3/4",
    alt: "نگارهٔ هنری بازآفرینی‌شده با الهام از عطار نیشابوری",
    sizes: "(max-width: 640px) 50vw, 25vw",
    attribution: "نگارهٔ هنری اختصاصی قفسه کهن (بازآفرینی غیرعکاسانه)",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/authors/attar.webp",
  },
  molana: {
    id: "author-molana",
    kind: "author",
    src: null,
    width: 720,
    height: 960,
    aspectRatio: "3/4",
    alt: "نشان ادبی مولانا جلال‌الدین بلخی",
    sizes: "(max-width: 640px) 50vw, 25vw",
    attribution: "در انتظار نگارهٔ هنری نهایی",
    license: "Pending Commission",
    isArtisticInterpretation: true,
    isFinalArtwork: false,
    plannedPath: "/public/classics/artwork/authors/molana.webp",
    artBrief: "720x960 (3:4) Persian miniature painterly portrait of a 13th-century mystic master in deep indigo and muted gold robe in an arched candlelit niche, no text.",
  },
  hafez: {
    id: "author-hafez",
    kind: "author",
    src: null,
    width: 720,
    height: 960,
    aspectRatio: "3/4",
    alt: "نشان ادبی حافظ شیرازی",
    sizes: "(max-width: 640px) 50vw, 25vw",
    attribution: "در انتظار نگارهٔ هنری نهایی",
    license: "Pending Commission",
    isArtisticInterpretation: true,
    isFinalArtwork: false,
    plannedPath: "/public/classics/artwork/authors/hafez.webp",
    artBrief: "720x960 (3:4) Persian miniature painterly portrait of a 14th-century Shiraz lyric poet in violet-indigo robe with reed pen and wild rose beneath a twilight arch, no text.",
  },
  nezami: {
    id: "author-nezami",
    kind: "author",
    src: null,
    width: 720,
    height: 960,
    aspectRatio: "3/4",
    alt: "نشان ادبی نظامی گنجوی",
    sizes: "(max-width: 640px) 50vw, 25vw",
    attribution: "در انتظار نگارهٔ هنری نهایی",
    license: "Pending Commission",
    isArtisticInterpretation: true,
    isFinalArtwork: false,
    plannedPath: "/public/classics/artwork/authors/nezami.webp",
    artBrief: "720x960 (3:4) Persian miniature painterly portrait of a 12th-century master storyteller in plum-burgundy cloak beside pomegranate blossoms in an arched study, no text.",
  },
  khayyam: {
    id: "author-khayyam",
    kind: "author",
    src: null,
    width: 720,
    height: 960,
    aspectRatio: "3/4",
    alt: "نشان ادبی حکیم عمر خیام",
    sizes: "(max-width: 640px) 50vw, 25vw",
    attribution: "در انتظار نگارهٔ هنری نهایی",
    license: "Pending Commission",
    isArtisticInterpretation: true,
    isFinalArtwork: false,
    plannedPath: "/public/classics/artwork/authors/khayyam.webp",
    artBrief: "720x960 (3:4) Persian miniature painterly portrait of an 11th-century Persian astronomer-poet in slate-blue robe beside a brass astrolabe under a starry Nishapur arch, no text.",
  },
  "asadi-tusi": {
    id: "author-asadi-tusi",
    kind: "author",
    src: null,
    width: 720,
    height: 960,
    aspectRatio: "3/4",
    alt: "نشان ادبی اسدی توسی",
    sizes: "(max-width: 640px) 50vw, 25vw",
    attribution: "در انتظار نگارهٔ هنری نهایی",
    license: "Pending Commission",
    isArtisticInterpretation: true,
    isFinalArtwork: false,
    plannedPath: "/public/classics/artwork/authors/asadi-tusi.webp",
    artBrief: "720x960 (3:4) Persian miniature painterly portrait of an 11th-century Khorasan epic poet in bronze-burgundy cloak holding a parchment scroll before mountain arches, no text.",
  },
};

export const WORK_BANNER_ARTWORK: Record<string, ArtworkEntry> = {
  shahnameh: {
    id: "banner-shahnameh",
    kind: "work-banner",
    src: "/classics/artwork/categories/epic-mythology.webp",
    width: 1280,
    height: 800,
    aspectRatio: "16/10",
    alt: "چشم‌انداز حماسی شاهنامهٔ فردوسی؛ کوهستان البرز و پرواز سیمرغ",
    sizes: "100vw",
    attribution: "نگارهٔ اختصاصی قفسه کهن",
    license: "Ghafaseh Classical Original Asset",
    isArtisticInterpretation: true,
    isFinalArtwork: true,
    plannedPath: "/public/classics/artwork/works/shahnameh-banner.webp",
  },
};

export function getHeroArtwork(key = "home-hero"): ArtworkEntry {
  return HERO_ARTWORK[key] ?? HERO_ARTWORK["home-hero"];
}

export function getCategoryArtwork(slug: LiteraryCategorySlug): ArtworkEntry {
  return CATEGORY_ARTWORK[slug];
}

export function getAuthorArtwork(authorId: string): ArtworkEntry | null {
  return AUTHOR_ARTWORK[authorId] ?? null;
}

export function getWorkBannerArtwork(
  workId: string,
  primaryCategorySlug: LiteraryCategorySlug,
): ArtworkEntry {
  return WORK_BANNER_ARTWORK[workId] ?? CATEGORY_ARTWORK[primaryCategorySlug];
}
