import type { Metadata } from "next";

import { getSiteSettings } from "@/lib/settings/service";
import {
  getSiteMetadataBase,
  normalizeCanonicalPath,
  toAbsoluteUrl,
} from "@/lib/seo/site";

type ArticleOpenGraphMeta = {
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  section?: string;
  tags?: string[];
};

type PageMetadataInput = {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  type?: "website" | "article" | "book" | "profile";
  keywords?: string[];
  noIndex?: boolean;
  robots?: Metadata["robots"];
  article?: ArticleOpenGraphMeta;
};

function normalizeDescription(description: string | null | undefined) {
  const value = description?.trim();
  if (!value) return undefined;
  return value.length <= 160 ? value : `${value.slice(0, 157)}...`;
}

export async function buildPageMetadata({
  title,
  description,
  path,
  image,
  type = "website",
  keywords = [],
  noIndex = false,
  robots,
  article,
}: PageMetadataInput): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteName = settings.siteName?.trim() || "قفسه";
  const resolvedTitle = title.includes(siteName) ? title : `${title} | ${siteName}`;
  const resolvedDescription =
    normalizeDescription(description) ||
    normalizeDescription(settings.seoDescription) ||
    normalizeDescription(settings.siteDescription) ||
    "قفسه، پلتفرم فارسی کشف کتاب، مطالعه، خلاصه و تحلیل آثار ادبی.";
  const ogImage = toAbsoluteUrl(
    image?.trim() || settings.ogImageUrl?.trim() || "/og-image.png",
  );
  const canonicalPath = normalizeCanonicalPath(path);

  const openGraphBase = {
    title: resolvedTitle,
    description: resolvedDescription,
    url: canonicalPath,
    siteName,
    locale: "fa_IR",
    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: resolvedTitle,
      },
    ],
  };

  const openGraph: Metadata["openGraph"] =
    type === "article"
      ? {
          ...openGraphBase,
          type: "article",
          publishedTime: article?.publishedTime,
          modifiedTime: article?.modifiedTime,
          authors: article?.authors?.length ? article.authors : undefined,
          section: article?.section,
          tags: article?.tags?.length ? article.tags : undefined,
        }
      : {
          ...openGraphBase,
          type,
        };

  const resolvedRobots: Metadata["robots"] =
    robots ??
    (noIndex
      ? {
          index: false,
          follow: true,
          googleBot: {
            index: false,
            follow: true,
          },
        }
      : undefined);

  return {
    metadataBase: getSiteMetadataBase(),
    title: resolvedTitle,
    description: resolvedDescription,
    keywords: keywords.length ? keywords : undefined,
    alternates: {
      canonical: canonicalPath,
    },
    ...(resolvedRobots ? { robots: resolvedRobots } : {}),
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: resolvedTitle,
      description: resolvedDescription,
      images: [ogImage],
    },
  };
}
