import { and, asc, count, eq, isNotNull, isNull, max } from "drizzle-orm";

import { db } from "@/db";
import {
  BlogCategory,
  BlogPost,
  CatalogBook,
  ReferenceItem,
  StaticPage,
} from "@/db/schema";
import { getReadingListsOverview } from "@/lib/book/reading-lists-service";
import { cachePublicData } from "@/lib/cache/public-data";
import { getSiteOrigin } from "@/lib/seo/site";
import {
  SITEMAP_CHUNK_SIZE,
  isClassicsPublicSitemapEnabled,
  renderSitemapIndexXml,
  renderUrlSetXml,
  type SitemapIndexEntry,
  type SitemapUrlEntry,
} from "@/lib/seo/sitemap-xml";

export {
  SITEMAP_CHUNK_SIZE,
  isClassicsPublicSitemapEnabled,
  renderSitemapIndexXml,
  renderUrlSetXml,
  type SitemapIndexEntry,
  type SitemapUrlEntry,
};

const STATIC_PUBLIC_ROUTES = [
  { path: "/", changeFrequency: "daily" as const, priority: 1.0 },
  { path: "/blog", changeFrequency: "daily" as const, priority: 0.9 },
  { path: "/books", changeFrequency: "daily" as const, priority: 0.8 },
  { path: "/discover", changeFrequency: "weekly" as const, priority: 0.7 },
  { path: "/lists", changeFrequency: "weekly" as const, priority: 0.7 },
  { path: "/authors", changeFrequency: "weekly" as const, priority: 0.7 },
  { path: "/translators", changeFrequency: "weekly" as const, priority: 0.6 },
  { path: "/publishers", changeFrequency: "weekly" as const, priority: 0.6 },
  { path: "/genres", changeFrequency: "weekly" as const, priority: 0.7 },
] as const;

async function loadSitemapIndexEntries(): Promise<SitemapIndexEntry[]> {
  const origin = getSiteOrigin();

  const [
    booksMeta,
    authorsMeta,
    translatorsMeta,
    publishersMeta,
    blogMeta,
    categoriesMeta,
    staticMeta,
  ] = await Promise.all([
    db
      .select({ total: count(), lastMod: max(CatalogBook.updatedAt) })
      .from(CatalogBook)
      .where(and(eq(CatalogBook.status, "APPROVED"), isNotNull(CatalogBook.slug))),
    db
      .select({ total: count(), lastMod: max(ReferenceItem.updatedAt) })
      .from(ReferenceItem)
      .where(
        and(
          eq(ReferenceItem.type, "AUTHOR"),
          eq(ReferenceItem.status, "APPROVED"),
          isNotNull(ReferenceItem.slug),
          isNull(ReferenceItem.canonicalReferenceId),
        ),
      ),
    db
      .select({ total: count(), lastMod: max(ReferenceItem.updatedAt) })
      .from(ReferenceItem)
      .where(
        and(
          eq(ReferenceItem.type, "TRANSLATOR"),
          eq(ReferenceItem.status, "APPROVED"),
          isNotNull(ReferenceItem.slug),
          isNull(ReferenceItem.canonicalReferenceId),
        ),
      ),
    db
      .select({ total: count(), lastMod: max(ReferenceItem.updatedAt) })
      .from(ReferenceItem)
      .where(
        and(
          eq(ReferenceItem.type, "PUBLISHER"),
          eq(ReferenceItem.status, "APPROVED"),
          isNotNull(ReferenceItem.slug),
          isNull(ReferenceItem.canonicalReferenceId),
        ),
      ),
    db
      .select({ total: count(), lastMod: max(BlogPost.updatedAt) })
      .from(BlogPost)
      .where(and(eq(BlogPost.status, "PUBLISHED"), isNotNull(BlogPost.publishedAt))),
    db
      .select({ lastMod: max(BlogCategory.updatedAt) })
      .from(BlogCategory),
    db
      .select({ lastMod: max(StaticPage.updatedAt) })
      .from(StaticPage)
      .where(eq(StaticPage.status, "PUBLISHED")),
  ]);

  const entries: SitemapIndexEntry[] = [
    { loc: `${origin}/sitemaps/pages.xml`, lastModified: staticMeta[0]?.lastMod ?? null },
  ];

  if ((blogMeta[0]?.total ?? 0) > 0) {
    entries.push({
      loc: `${origin}/sitemaps/blog.xml`,
      lastModified: blogMeta[0]?.lastMod ?? null,
    });
  }

  entries.push({
    loc: `${origin}/sitemaps/categories.xml`,
    lastModified: categoriesMeta[0]?.lastMod ?? null,
  });

  const addShards = (
    prefix: string,
    total: number,
    lastMod: Date | string | null | undefined,
  ) => {
    const pages = Math.ceil(total / SITEMAP_CHUNK_SIZE);
    for (let page = 1; page <= pages; page += 1) {
      entries.push({
        loc: `${origin}/sitemaps/${prefix}-${page}.xml`,
        lastModified: lastMod ?? null,
      });
    }
  };

  addShards("books", booksMeta[0]?.total ?? 0, booksMeta[0]?.lastMod);
  addShards("authors", authorsMeta[0]?.total ?? 0, authorsMeta[0]?.lastMod);
  addShards("translators", translatorsMeta[0]?.total ?? 0, translatorsMeta[0]?.lastMod);
  addShards("publishers", publishersMeta[0]?.total ?? 0, publishersMeta[0]?.lastMod);

  if (isClassicsPublicSitemapEnabled()) {
    entries.push({ loc: `${origin}/classics/sitemap.xml` });
  }

  return entries;
}

async function loadPagesSitemap(): Promise<SitemapUrlEntry[]> {
  const origin = getSiteOrigin();
  const [staticPages, publicLists] = await Promise.all([
    db
      .select({ slug: StaticPage.slug, updatedAt: StaticPage.updatedAt })
      .from(StaticPage)
      .where(eq(StaticPage.status, "PUBLISHED"))
      .orderBy(asc(StaticPage.slug)),
    getReadingListsOverview(),
  ]);

  return [
    ...STATIC_PUBLIC_ROUTES.map((route) => ({
      url: route.path === "/" ? `${origin}/` : `${origin}${route.path}`,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...publicLists.map((list) => ({
      url: `${origin}/lists/${encodeURIComponent(list.slug)}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...staticPages.map((page) => ({
      url: `${origin}/${encodeURIComponent(page.slug)}`,
      lastModified: page.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}

async function loadBlogSitemap(): Promise<SitemapUrlEntry[]> {
  const origin = getSiteOrigin();
  const posts = await db
    .select({
      slug: BlogPost.slug,
      updatedAt: BlogPost.updatedAt,
    })
    .from(BlogPost)
    .where(and(eq(BlogPost.status, "PUBLISHED"), isNotNull(BlogPost.publishedAt)))
    .orderBy(asc(BlogPost.id));

  return posts.map((post) => ({
    url: `${origin}/blog/${encodeURIComponent(post.slug)}`,
    lastModified: post.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));
}

async function loadCategoriesSitemap(): Promise<SitemapUrlEntry[]> {
  const origin = getSiteOrigin();
  const [blogCategories, genres, countries] = await Promise.all([
    db
      .selectDistinct({
        slug: BlogCategory.slug,
        updatedAt: BlogCategory.updatedAt,
      })
      .from(BlogCategory)
      .innerJoin(BlogPost, eq(BlogPost.categoryId, BlogCategory.id))
      .where(and(eq(BlogPost.status, "PUBLISHED"), isNotNull(BlogPost.publishedAt))),
    db
      .select({
        slug: ReferenceItem.slug,
        updatedAt: ReferenceItem.updatedAt,
      })
      .from(ReferenceItem)
      .where(
        and(
          eq(ReferenceItem.type, "GENRE"),
          eq(ReferenceItem.status, "APPROVED"),
          isNotNull(ReferenceItem.slug),
          isNull(ReferenceItem.canonicalReferenceId),
        ),
      )
      .orderBy(asc(ReferenceItem.id)),
    db
      .select({
        slug: ReferenceItem.slug,
        updatedAt: ReferenceItem.updatedAt,
      })
      .from(ReferenceItem)
      .where(
        and(
          eq(ReferenceItem.type, "COUNTRY"),
          eq(ReferenceItem.status, "APPROVED"),
          isNotNull(ReferenceItem.slug),
          isNull(ReferenceItem.canonicalReferenceId),
        ),
      )
      .orderBy(asc(ReferenceItem.id)),
  ]);

  return [
    ...blogCategories.map((category) => ({
      url: `${origin}/blog/category/${encodeURIComponent(category.slug)}`,
      lastModified: category.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...genres.map((genre) => ({
      url: `${origin}/genres/${encodeURIComponent(genre.slug as string)}`,
      lastModified: genre.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...countries.map((country) => ({
      url: `${origin}/countries/${encodeURIComponent(country.slug as string)}`,
      lastModified: country.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}

async function loadBooksSitemapShard(page: number): Promise<SitemapUrlEntry[]> {
  const origin = getSiteOrigin();
  const offset = (page - 1) * SITEMAP_CHUNK_SIZE;
  const rows = await db
    .select({
      slug: CatalogBook.slug,
      updatedAt: CatalogBook.updatedAt,
    })
    .from(CatalogBook)
    .where(and(eq(CatalogBook.status, "APPROVED"), isNotNull(CatalogBook.slug)))
    .orderBy(asc(CatalogBook.id))
    .limit(SITEMAP_CHUNK_SIZE)
    .offset(offset);

  return rows
    .filter((row): row is { slug: string; updatedAt: Date } => Boolean(row.slug?.trim()))
    .map((book) => ({
      url: `${origin}/book/${encodeURIComponent(book.slug.trim())}`,
      lastModified: book.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));
}

async function loadReferenceSitemapShard(
  type: "AUTHOR" | "TRANSLATOR" | "PUBLISHER",
  routeSegment: "authors" | "translators" | "publishers",
  page: number,
): Promise<SitemapUrlEntry[]> {
  const origin = getSiteOrigin();
  const offset = (page - 1) * SITEMAP_CHUNK_SIZE;
  const rows = await db
    .select({
      slug: ReferenceItem.slug,
      updatedAt: ReferenceItem.updatedAt,
    })
    .from(ReferenceItem)
    .where(
      and(
        eq(ReferenceItem.type, type),
        eq(ReferenceItem.status, "APPROVED"),
        isNotNull(ReferenceItem.slug),
        isNull(ReferenceItem.canonicalReferenceId),
      ),
    )
    .orderBy(asc(ReferenceItem.id))
    .limit(SITEMAP_CHUNK_SIZE)
    .offset(offset);

  return rows
    .filter((row): row is { slug: string; updatedAt: Date } => Boolean(row.slug?.trim()))
    .map((item) => ({
      url: `${origin}/${routeSegment}/${encodeURIComponent(item.slug.trim())}`,
      lastModified: item.updatedAt,
      changeFrequency: "weekly" as const,
      priority: type === "AUTHOR" ? 0.7 : 0.5,
    }));
}

export const getCachedSitemapIndexEntries = cachePublicData(
  loadSitemapIndexEntries,
  "seo:sitemap-index",
  3600,
);

const cachedPagesSitemap = cachePublicData(loadPagesSitemap, "seo:sitemap:pages", 3600);
const cachedBlogSitemap = cachePublicData(loadBlogSitemap, "seo:sitemap:blog", 3600);
const cachedCategoriesSitemap = cachePublicData(
  loadCategoriesSitemap,
  "seo:sitemap:categories",
  3600,
);
const cachedBooksShard = cachePublicData(loadBooksSitemapShard, "seo:sitemap:books", 3600);
const cachedReferenceShard = cachePublicData(
  loadReferenceSitemapShard,
  "seo:sitemap:references",
  3600,
);

export async function resolveNamedSitemap(
  rawName: string,
): Promise<SitemapUrlEntry[] | null> {
  const name = rawName.trim().toLowerCase();
  if (!name.endsWith(".xml")) return null;
  const stem = name.slice(0, -4);

  if (stem === "pages") return cachedPagesSitemap();
  if (stem === "blog") return cachedBlogSitemap();
  if (stem === "categories") return cachedCategoriesSitemap();

  const shardMatch = /^(books|authors|translators|publishers)-(\d+)$/.exec(stem);
  if (!shardMatch) return null;

  const [, kind, rawPage] = shardMatch;
  const page = Number.parseInt(rawPage, 10);
  if (!Number.isFinite(page) || page < 1 || page > 100) return null;

  if (kind === "books") return cachedBooksShard(page);
  if (kind === "authors") return cachedReferenceShard("AUTHOR", "authors", page);
  if (kind === "translators") {
    return cachedReferenceShard("TRANSLATOR", "translators", page);
  }
  if (kind === "publishers") {
    return cachedReferenceShard("PUBLISHER", "publishers", page);
  }

  return null;
}
