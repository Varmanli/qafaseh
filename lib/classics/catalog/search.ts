import {
  getAllCategories,
  getFeaturedAuthors,
  getFeaturedWorks,
  searchClassicalCatalog,
  type ClassicalAuthor,
  type ClassicalWork,
  type LiteraryCategory,
} from "./index";

export type SearchResultType = "all" | "works" | "authors" | "categories";

export type SearchPageParams = Record<string, string | string[] | undefined>;

export const MAX_SEARCH_QUERY_LENGTH = 120;

const VALID_TYPES: readonly SearchResultType[] = [
  "all",
  "works",
  "authors",
  "categories",
];

function firstParam(params: SearchPageParams, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export interface ClassicalSearchFilters {
  q: string;
  type: SearchResultType;
}

export interface ClassicalSearchPageState {
  filters: ClassicalSearchFilters;
  hasQuery: boolean;
  invalidQuery: boolean;
  counts: {
    all: number;
    works: number;
    authors: number;
    categories: number;
  };
  categories: LiteraryCategory[];
  works: ClassicalWork[];
  authors: ClassicalAuthor[];
  page: number;
  pageCount: number;
  discovery: {
    categories: LiteraryCategory[];
    featuredWorks: ClassicalWork[];
    featuredAuthors: ClassicalAuthor[];
  };
}

function paginateItems<T>(
  items: T[],
  rawPage: string,
  pageSize: number,
): { items: T[]; page: number; pageCount: number } {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const requested = Number(rawPage);
  const page = Math.min(
    pageCount,
    Number.isSafeInteger(requested) && requested > 0 ? requested : 1,
  );
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageCount,
  };
}

export function resolveClassicalSearch(
  params: SearchPageParams,
): ClassicalSearchPageState {
  const rawQuery = firstParam(params, "q").trim();
  const rawType = firstParam(params, "type");
  const rawPage = firstParam(params, "page");

  const type: SearchResultType = VALID_TYPES.includes(
    rawType as SearchResultType,
  )
    ? (rawType as SearchResultType)
    : "all";

  const discovery = {
    categories: getAllCategories(),
    featuredWorks: getFeaturedWorks().slice(0, 6),
    featuredAuthors: getFeaturedAuthors().slice(0, 4),
  };

  if (rawQuery.length > MAX_SEARCH_QUERY_LENGTH) {
    return {
      filters: { q: rawQuery.slice(0, MAX_SEARCH_QUERY_LENGTH), type },
      hasQuery: true,
      invalidQuery: true,
      counts: { all: 0, works: 0, authors: 0, categories: 0 },
      categories: [],
      works: [],
      authors: [],
      page: 1,
      pageCount: 1,
      discovery,
    };
  }

  const query = rawQuery;
  if (!query) {
    return {
      filters: { q: "", type: "all" },
      hasQuery: false,
      invalidQuery: false,
      counts: { all: 0, works: 0, authors: 0, categories: 0 },
      categories: [],
      works: [],
      authors: [],
      page: 1,
      pageCount: 1,
      discovery,
    };
  }

  const matched = searchClassicalCatalog(query);
  const counts = {
    all:
      matched.categories.length + matched.works.length + matched.authors.length,
    works: matched.works.length,
    authors: matched.authors.length,
    categories: matched.categories.length,
  };

  if (type === "works") {
    const paged = paginateItems(matched.works, rawPage, 18);
    return {
      filters: { q: query, type },
      hasQuery: true,
      invalidQuery: false,
      counts,
      categories: [],
      works: paged.items,
      authors: [],
      page: paged.page,
      pageCount: paged.pageCount,
      discovery,
    };
  }

  if (type === "authors") {
    const paged = paginateItems(matched.authors, rawPage, 12);
    return {
      filters: { q: query, type },
      hasQuery: true,
      invalidQuery: false,
      counts,
      categories: [],
      works: [],
      authors: paged.items,
      page: paged.page,
      pageCount: paged.pageCount,
      discovery,
    };
  }

  if (type === "categories") {
    const paged = paginateItems(matched.categories, rawPage, 8);
    return {
      filters: { q: query, type },
      hasQuery: true,
      invalidQuery: false,
      counts,
      categories: paged.items,
      works: [],
      authors: [],
      page: paged.page,
      pageCount: paged.pageCount,
      discovery,
    };
  }

  // "all" mixed view: bounded sections for readability
  return {
    filters: { q: query, type: "all" },
    hasQuery: true,
    invalidQuery: false,
    counts,
    categories: matched.categories.slice(0, 8),
    works: matched.works.slice(0, 12),
    authors: matched.authors.slice(0, 8),
    page: 1,
    pageCount: 1,
    discovery,
  };
}

export function searchPageHref(
  filters: Partial<ClassicalSearchFilters>,
  page = 1,
): string {
  const params = new URLSearchParams();
  const q = (filters.q ?? "").trim();
  if (q) params.set("q", q);
  if (filters.type && filters.type !== "all") params.set("type", filters.type);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/classics/search?${params}` : "/classics/search";
}
