import { CLASSICAL_AUTHORS } from "./authors";
import { CATEGORY_SLUGS, LITERARY_CATEGORIES } from "./categories";
import type {
  ClassicalAuthor,
  ClassicalWork,
  LiteraryCategory,
  LiteraryCategorySlug,
  LiteraryReference,
  PublicationStatus,
  TextForm,
  WorkNavigationTabKey,
} from "./types";
import {
  CLASSICAL_WORKS,
  LITERARY_REFERENCES,
  WORK_CATEGORY_RELATIONS,
} from "./works";
import {
  filterVisibleWorks,
  getVisibleWorkSlugs,
  isWorkHrefVisible,
  isWorkSlugVisible,
  parseVisibleWorkSlugs,
} from "./visibility";

export * from "./types";
export {
  CATEGORY_SLUGS,
  CLASSICAL_AUTHORS,
  CLASSICAL_WORKS,
  LITERARY_CATEGORIES,
  LITERARY_REFERENCES,
  WORK_CATEGORY_RELATIONS,
  filterVisibleWorks,
  getVisibleWorkSlugs,
  isWorkHrefVisible,
  isWorkSlugVisible,
  parseVisibleWorkSlugs,
};

export function getVisibleClassicalWorks(): ClassicalWork[] {
  return filterVisibleWorks(CLASSICAL_WORKS);
}

export function getCatalogWorkBySlug(slug: string): ClassicalWork | undefined {
  return worksBySlug.get(slug);
}

const categoriesBySlug = new Map<LiteraryCategorySlug, LiteraryCategory>(
  LITERARY_CATEGORIES.map((category) => [category.slug, category]),
);

const authorsById = new Map<string, ClassicalAuthor>(
  CLASSICAL_AUTHORS.map((author) => [author.id, author]),
);

const authorsBySlug = new Map<string, ClassicalAuthor>(
  CLASSICAL_AUTHORS.map((author) => [author.slug, author]),
);

const worksById = new Map<string, ClassicalWork>(
  CLASSICAL_WORKS.map((work) => [work.id, work]),
);

const worksBySlug = new Map<string, ClassicalWork>(
  CLASSICAL_WORKS.map((work) => [work.slug, work]),
);

const referencesById = new Map<string, LiteraryReference>(
  LITERARY_REFERENCES.map((ref) => [ref.id, ref]),
);

export function getAllCategories(): LiteraryCategory[] {
  return [...LITERARY_CATEGORIES].sort((a, b) => a.order - b.order);
}

export function getCategoryBySlug(slug: string): LiteraryCategory | undefined {
  return categoriesBySlug.get(slug as LiteraryCategorySlug);
}

export function getAuthorById(id: string | null): ClassicalAuthor | undefined {
  if (!id) return undefined;
  return authorsById.get(id);
}

export function getAuthorBySlug(slug: string): ClassicalAuthor | undefined {
  return authorsBySlug.get(slug);
}

export function getWorkBySlug(slug: string): ClassicalWork | undefined {
  if (!isWorkSlugVisible(slug)) return undefined;
  return worksBySlug.get(slug);
}

export function getWorkDetailHref(work: Pick<ClassicalWork, "slug">): string {
  return `/classics/works/${work.slug}`;
}

export function getAuthorProfileHref(
  author: Pick<ClassicalAuthor, "slug">,
): string {
  return `/classics/authors/${author.slug}`;
}

export function getReferencesByIds(ids?: string[]): LiteraryReference[] {
  if (!ids?.length) return [];
  return ids
    .map((id) => referencesById.get(id))
    .filter((ref): ref is LiteraryReference => Boolean(ref));
}

export function getRelatedAuthors(
  author: ClassicalAuthor,
  limit = 4,
): ClassicalAuthor[] {
  const categorySet = new Set(author.categorySlugs);
  return CLASSICAL_AUTHORS.filter(
    (candidate) =>
      candidate.id !== author.id &&
      candidate.categorySlugs.some((slug) => categorySet.has(slug)),
  ).slice(0, limit);
}

export const WORK_TAB_LABELS: Record<WorkNavigationTabKey, string> = {
  overview: "معرفی اثر",
  "original-text": "متن اصلی",
  toc: "فهرست مطالب",
  stories: "داستان‌ها و حکایت‌ها",
  characters: "شخصیت‌ها",
  commentary: "شرح و معنی",
  editions: "نسخه‌ها و منابع",
};

/**
 * Returns only relevant navigation tabs for a given work so empty or
 * genre-inappropriate tabs (e.g. character encyclopedia on a ghazal divan)
 * are never displayed.
 */
export function getWorkNavigationTabs(
  work: ClassicalWork,
): WorkNavigationTabKey[] {
  if (work.navigationTabs?.length) {
    return work.navigationTabs;
  }

  const tabs: WorkNavigationTabKey[] = ["overview"];
  if (work.sections?.length) {
    tabs.push("toc");
  }
  if (work.status === "available" || work.status === "in_progress") {
    tabs.push("original-text");
  }
  if (work.editions?.length || work.referenceIds?.length) {
    tabs.push("editions");
  }
  return tabs;
}

export function getWorkAuthorName(work: ClassicalWork): string {
  const author = getAuthorById(work.authorId);
  if (author) return author.name;
  return work.authorLabel ?? "پدیدآور ناشناخته";
}

export function getCategoriesForWork(workId: string): LiteraryCategory[] {
  return WORK_CATEGORY_RELATIONS.filter((rel) => rel.workId === workId)
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.order - b.order)
    .map((rel) => categoriesBySlug.get(rel.categorySlug))
    .filter((cat): cat is LiteraryCategory => Boolean(cat));
}

export function getPrimaryCategoryForWork(workId: string): LiteraryCategory | undefined {
  return getCategoriesForWork(workId)[0];
}

export function getWorksByCategory(slug: LiteraryCategorySlug): ClassicalWork[] {
  return WORK_CATEGORY_RELATIONS.filter((rel) => rel.categorySlug === slug)
    .sort((a, b) => a.order - b.order)
    .map((rel) => worksById.get(rel.workId))
    .filter((work): work is ClassicalWork => Boolean(work && isWorkSlugVisible(work.slug)));
}

export function getCategoryWorkCount(slug: LiteraryCategorySlug): number {
  return getWorksByCategory(slug).length;
}

export function getAuthorsByCategory(slug: LiteraryCategorySlug): ClassicalAuthor[] {
  const authorIdsFromWorks = new Set(
    getWorksByCategory(slug)
      .map((work) => work.authorId)
      .filter((id): id is string => Boolean(id)),
  );

  return CLASSICAL_AUTHORS.filter(
    (author) =>
      authorIdsFromWorks.has(author.id) || author.categorySlugs.includes(slug),
  );
}

export function getWorksByAuthor(authorId: string): ClassicalWork[] {
  return getVisibleClassicalWorks().filter((work) => work.authorId === authorId);
}

export function getFeaturedWorks(): ClassicalWork[] {
  const desiredOrder = [
    "shahnameh",
    "golestan",
    "bustan",
    "mantiq-al-tayr",
    "masnavi-manavi",
    "divan-hafez",
    "khamseh-nezami",
    "garshaspnameh",
  ];
  return desiredOrder
    .map((id) => worksById.get(id))
    .filter((work): work is ClassicalWork => Boolean(work && isWorkSlugVisible(work.slug)));
}

export function getHeritageWorks(): ClassicalWork[] {
  const desiredOrder = [
    "garshaspnameh",
    "borzunameh",
    "faramarznameh",
    "banu-goshasbnameh",
    "bahmannameh",
    "kushnameh",
    "samak-e-ayyar",
    "marzbannameh",
  ];
  return desiredOrder
    .map((id) => worksById.get(id))
    .filter((work): work is ClassicalWork => Boolean(work && isWorkSlugVisible(work.slug)));
}

export function getFeaturedAuthors(): ClassicalAuthor[] {
  return CLASSICAL_AUTHORS.filter((author) => author.featured);
}

export function normalizePersianQuery(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replaceAll("\u200c", " ")
    .replace(/\s+/g, " ");
}

export interface ClassicalSearchResults {
  categories: LiteraryCategory[];
  works: ClassicalWork[];
  authors: ClassicalAuthor[];
}

export function searchClassicalCatalog(rawQuery: string): ClassicalSearchResults {
  const visibleWorks = getVisibleClassicalWorks();
  const q = normalizePersianQuery(rawQuery);
  if (!q) {
    return {
      categories: getAllCategories(),
      works: visibleWorks,
      authors: CLASSICAL_AUTHORS,
    };
  }

  const matches = (text: string | undefined) =>
    Boolean(text && normalizePersianQuery(text).includes(q));

  const categories = getAllCategories().filter(
    (cat) =>
      matches(cat.title) ||
      matches(cat.subtitle) ||
      matches(cat.shortDescription) ||
      matches(cat.introduction),
  );

  const authors = CLASSICAL_AUTHORS.filter(
    (author) =>
      matches(author.name) ||
      matches(author.fullName) ||
      matches(author.role) ||
      matches(author.shortBio) ||
      matches(author.era),
  );

  const works = visibleWorks.filter((work) => {
    const authorName = getWorkAuthorName(work);
    const workCats = getCategoriesForWork(work.id);
    return (
      matches(work.title) ||
      matches(work.subtitle) ||
      matches(work.shortDescription) ||
      matches(work.era) ||
      matches(authorName) ||
      workCats.some((cat) => matches(cat.title))
    );
  });

  return { categories, works, authors };
}

export const TEXT_FORM_LABELS: Record<TextForm, string> = {
  poetry: "نظم",
  prose: "نثر",
  mixed: "نظم و نثر",
};

export const PUBLICATION_STATUS_META: Record<
  PublicationStatus,
  { label: string; shortLabel: string; description: string }
> = {
  available: {
    label: "در دسترس برای مطالعه",
    shortLabel: "در دسترس",
    description: "متن و بخش‌های این اثر برای مطالعه آماده است.",
  },
  in_progress: {
    label: "تالار فعال — در حال تکمیل",
    shortLabel: "تالار فعال",
    description: "بخش روایت‌ها و ناموران فعال است و متن کامل در فاز بعدی افزوده می‌شود.",
  },
  upcoming: {
    label: "به‌زودی منتشر می‌شود",
    shortLabel: "به‌زودی",
    description: "در صف اولویت آماده‌سازی و تصحیح برای انتشار در قفسه کهن.",
  },
  planned: {
    label: "در برنامهٔ انتشار",
    shortLabel: "در برنامهٔ انتشار",
    description: "به‌عنوان بخشی از فهرست میراث ادبی ایران ثبت شده و در فازهای آینده منتشر می‌شود.",
  },
};

export function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] ?? digit);
}
