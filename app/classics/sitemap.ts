import type { MetadataRoute } from "next";
import { db } from "@/db";
import { characters, stories } from "@/db/classics";
import { eq } from "drizzle-orm";
import {
  CATEGORY_SLUGS,
  CLASSICAL_AUTHORS,
  getVisibleClassicalWorks,
} from "@/lib/classics/catalog";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { toAbsoluteUrl } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (
    process.env.CLASSICS_ENABLED === "false" ||
    process.env.CLASSICS_PUBLIC_INDEX !== "true"
  ) {
    return [];
  }

  const staticClassicalUrls: MetadataRoute.Sitemap = [
    { url: toAbsoluteUrl("/classics") },
    { url: toAbsoluteUrl("/classics/works") },
    { url: toAbsoluteUrl("/classics/authors") },
    { url: toAbsoluteUrl("/classics/categories") },
    ...CATEGORY_SLUGS.map((slug) => ({
      url: toAbsoluteUrl(`/classics/categories/${slug}`),
    })),
    ...CLASSICAL_AUTHORS.map((author) => ({
      url: toAbsoluteUrl(`/classics/authors/${author.slug}`),
    })),
    ...getVisibleClassicalWorks().map((work) => ({
      url: toAbsoluteUrl(`/classics/works/${work.slug}`),
    })),
    { url: toAbsoluteUrl(SHAHNAMEH_ROUTES.stories) },
    { url: toAbsoluteUrl(SHAHNAMEH_ROUTES.characters) },
    { url: toAbsoluteUrl(SHAHNAMEH_ROUTES.lineage) },
    { url: toAbsoluteUrl(SHAHNAMEH_ROUTES.dynasties) },
    { url: toAbsoluteUrl(SHAHNAMEH_ROUTES.sources) },
  ];

  const [people, narratives] = await Promise.all([
    db.select().from(characters),
    db.select().from(stories).where(eq(stories.status, "published")),
  ]);

  return [
    ...staticClassicalUrls,
    ...people.map((c) => ({
      url: toAbsoluteUrl(SHAHNAMEH_ROUTES.character(c.slug)),
      lastModified: new Date(c.updatedAt),
    })),
    ...narratives.map((s) => ({
      url: toAbsoluteUrl(SHAHNAMEH_ROUTES.story(s.slug)),
      lastModified: new Date(s.updatedAt),
    })),
  ];
}
