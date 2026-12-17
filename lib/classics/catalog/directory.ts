import {
  CLASSICAL_AUTHORS, getAllCategories, getCategoriesForWork, getVisibleClassicalWorks,
  getWorkAuthorName, normalizePersianQuery, PUBLICATION_STATUS_META, TEXT_FORM_LABELS,
  type LiteraryCategorySlug, type PublicationStatus, type TextForm,
} from "./index";

export type DirectorySearchParams = Record<string, string | string[] | undefined>;

function first(params: DirectorySearchParams, name: string) {
  const value = params[name];
  return (Array.isArray(value) ? value[0] : value) || "";
}

export function directoryFilters(params: DirectorySearchParams) {
  const category = first(params, "category");
  const form = first(params, "form");
  const status = first(params, "status");
  const sort = first(params, "sort");
  return {
    q: first(params, "q").slice(0, 200),
    category: getAllCategories().some(item => item.slug === category) ? category as LiteraryCategorySlug : "all" as const,
    form: Object.keys(TEXT_FORM_LABELS).includes(form) ? form as TextForm : "all" as const,
    status: Object.keys(PUBLICATION_STATUS_META).includes(status) ? status as PublicationStatus : "all" as const,
    sort: sort === "name-asc" || sort === "name-desc" ? sort : "catalog",
  };
}

function paginate<T>(items: T[], params: DirectorySearchParams, pageSize: number) {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const requested = Number(first(params, "page"));
  const page = Math.min(pageCount, Number.isSafeInteger(requested) && requested > 0 ? requested : 1);
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, pageCount, pageSize };
}

export function authorsDirectory(params: DirectorySearchParams) {
  const filters = directoryFilters(params);
  const q = normalizePersianQuery(filters.q);
  const items = CLASSICAL_AUTHORS.filter(author =>
    (filters.category === "all" || author.categorySlugs.includes(filters.category)) &&
    (!q || [author.name, author.fullName, author.role, author.shortBio, author.era].some(value => normalizePersianQuery(value).includes(q)))
  );
  if (filters.sort !== "catalog") {
    const direction = filters.sort === "name-desc" ? -1 : 1;
    items.sort((a, b) => direction * a.name.localeCompare(b.name, "fa"));
  }
  return { ...paginate(items, params, 12), filters };
}

export function worksDirectory(params: DirectorySearchParams) {
  const filters = directoryFilters(params);
  const q = normalizePersianQuery(filters.q);
  const items = getVisibleClassicalWorks().filter(work =>
    (filters.form === "all" || work.textForm === filters.form) &&
    (filters.status === "all" || work.status === filters.status) &&
    (filters.category === "all" || getCategoriesForWork(work.id).some(category => category.slug === filters.category)) &&
    (!q || [work.title, work.subtitle || "", work.shortDescription, getWorkAuthorName(work)].some(value => normalizePersianQuery(value).includes(q)))
  );
  if (filters.sort !== "catalog") {
    const direction = filters.sort === "name-desc" ? -1 : 1;
    items.sort((a, b) => direction * a.title.localeCompare(b.title, "fa"));
  }
  return { ...paginate(items, params, 18), filters };
}

export function directoryPageHref(path: string, filters: ReturnType<typeof directoryFilters>, page: number) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category !== "all") params.set("category", filters.category);
  if (path === "/classics/works") {
    if (filters.form !== "all") params.set("form", filters.form);
    if (filters.status !== "all") params.set("status", filters.status);
  }
  if (filters.sort !== "catalog") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  return params.size ? `${path}?${params}` : path;
}
