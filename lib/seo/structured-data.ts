import { getSiteOrigin, toAbsoluteUrl } from "@/lib/seo/site";

type BreadcrumbItem = {
  name: string;
  url: string;
};

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildOrganizationJsonLd(input: {
  siteName?: string | null;
  logoUrl?: string | null;
  description?: string | null;
}) {
  const origin = getSiteOrigin();
  const name = input.siteName?.trim() || "قفسه";
  const logo = toAbsoluteUrl(input.logoUrl?.trim() || "/icons/pwa-512.png");

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${origin}/#organization`,
    name,
    url: `${origin}/`,
    description: input.description?.trim() || undefined,
    logo: {
      "@type": "ImageObject",
      url: logo,
    },
  };
}

export function buildWebSiteJsonLd(input: {
  siteName?: string | null;
  description?: string | null;
}) {
  const origin = getSiteOrigin();
  const name = input.siteName?.trim() || "قفسه";

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${origin}/#website`,
    name,
    url: `${origin}/`,
    inLanguage: "fa-IR",
    description: input.description?.trim() || undefined,
    publisher: {
      "@id": `${origin}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${origin}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildPersonJsonLd(input: {
  name: string;
  alternateName?: string | null;
  description?: string | null;
  image?: string | null;
  url: string;
  sameAs?: string | null;
  nationality?: string | null;
  jobTitle?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: input.name,
    alternateName: input.alternateName?.trim() || undefined,
    description: input.description?.trim() || undefined,
    image: input.image ? toAbsoluteUrl(input.image) : undefined,
    url: input.url,
    sameAs: input.sameAs?.trim() ? [input.sameAs.trim()] : undefined,
    nationality: input.nationality?.trim()
      ? { "@type": "Country", name: input.nationality.trim() }
      : undefined,
    jobTitle: input.jobTitle,
    mainEntityOfPage: input.url,
  };
}

export function buildPublisherOrganizationJsonLd(input: {
  name: string;
  alternateName?: string | null;
  description?: string | null;
  image?: string | null;
  url: string;
  sameAs?: string | null;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: input.name,
    alternateName: input.alternateName?.trim() || undefined,
    description: input.description?.trim() || undefined,
    logo: input.image ? toAbsoluteUrl(input.image) : undefined,
    url: input.url,
    sameAs: input.sameAs?.trim() ? [input.sameAs.trim()] : undefined,
    mainEntityOfPage: input.url,
  };
}

export function buildCollectionPageJsonLd(input: {
  name: string;
  description?: string | null;
  url: string;
  numberOfItems?: number;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.name,
    description: input.description?.trim() || undefined,
    url: input.url,
    inLanguage: "fa-IR",
    ...(typeof input.numberOfItems === "number"
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: input.numberOfItems,
          },
        }
      : {}),
  };
}

export function buildBlogPostingJsonLd(input: {
  headline: string;
  description?: string | null;
  image?: string | null;
  datePublished: string;
  dateModified: string;
  articleSection?: string | null;
  authorName?: string | null;
  canonicalUrl: string;
  wordCount?: number;
  siteName?: string | null;
  publisherLogoUrl?: string | null;
}) {
  const origin = getSiteOrigin();
  const siteName = input.siteName?.trim() || "قفسه";

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.headline,
    description: input.description?.trim() || undefined,
    image: input.image ? [toAbsoluteUrl(input.image)] : undefined,
    inLanguage: "fa-IR",
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    articleSection: input.articleSection || undefined,
    wordCount:
      typeof input.wordCount === "number" && input.wordCount > 0
        ? input.wordCount
        : undefined,
    author: input.authorName?.trim()
      ? [
          {
            "@type": "Person",
            name: input.authorName.trim(),
          },
        ]
      : undefined,
    publisher: {
      "@type": "Organization",
      "@id": `${origin}/#organization`,
      name: siteName,
      url: `${origin}/`,
      logo: {
        "@type": "ImageObject",
        url: toAbsoluteUrl(input.publisherLogoUrl?.trim() || "/icons/pwa-512.png"),
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": input.canonicalUrl,
    },
  };
}

export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
