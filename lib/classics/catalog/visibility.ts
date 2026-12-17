/**
 * Server-side & catalog-wide publication visibility filter for Qafaseh Kohan.
 *
 * Configure `CLASSICS_VISIBLE_WORK_SLUGS="shahnameh,golestan"` to restrict all
 * public pages, direct URLs, APIs, sitemaps, search, and related-work shelves
 * to an explicit allowlist of work slugs without deleting other works from the
 * database or catalog.
 */

export function parseVisibleWorkSlugs(
  raw: string | undefined = process.env.CLASSICS_VISIBLE_WORK_SLUGS,
): Set<string> | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "*") return null;

  const slugs = trimmed
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => /^[a-z0-9-]{1,160}$/.test(part));

  return new Set(slugs);
}

export function getVisibleWorkSlugs(): Set<string> | null {
  return parseVisibleWorkSlugs(process.env.CLASSICS_VISIBLE_WORK_SLUGS);
}

export function isWorkSlugVisible(slug: string): boolean {
  const allowlist = getVisibleWorkSlugs();
  if (!allowlist) return true;
  return allowlist.has(slug.trim().toLowerCase());
}

export function filterVisibleWorks<T extends { slug: string }>(
  works: readonly T[],
): T[] {
  const allowlist = getVisibleWorkSlugs();
  if (!allowlist) return [...works];
  return works.filter((work) => allowlist.has(work.slug.toLowerCase()));
}

/**
 * Returns false if an internal `/classics/works/<slug>` href points to a work
 * currently excluded by `CLASSICS_VISIBLE_WORK_SLUGS`.
 */
export function isWorkHrefVisible(href: string): boolean {
  const allowlist = getVisibleWorkSlugs();
  if (!allowlist) return true;
  const pathname = href.split(/[?#]/)[0] ?? "";
  const match = pathname.match(/^\/classics\/works\/([a-z0-9-]+)(?:\/|$)/i);
  if (!match?.[1]) return true;
  return allowlist.has(match[1].toLowerCase());
}
