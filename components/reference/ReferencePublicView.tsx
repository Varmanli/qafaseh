import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import BookArchiveFilters from "@/components/books/BookArchiveFilters";
import RelatedMagazineArticles from "@/components/blog/RelatedMagazineArticles";
import CollapsibleContent from "@/components/content/CollapsibleContent";
import PublicShell from "@/components/PublicShell";
import AuthorAvatar from "@/components/reference/AuthorAvatar";

import {
  getMagazineArticlesForAuthor,
  getMagazineArticlesForCountry,
  getMagazineArticlesForGenre,
} from "@/lib/blog/service";
import {
  type BookArchiveScope,
  getBookArchivePageData,
} from "@/lib/book/archive-service";
import { getSafeAuthorArchiveReturnPath } from "@/lib/reference/author-navigation";
import {
  getReferenceEntity,
  ROUTE_BY_TYPE,
} from "@/lib/reference/public-service";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { toAbsoluteUrl } from "@/lib/seo/site";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildPersonJsonLd,
  buildPublisherOrganizationJsonLd,
  serializeJsonLd,
} from "@/lib/seo/structured-data";
import { detectTextDirection } from "@/lib/text-direction";
import {
  REFERENCE_TYPE_LABELS,
  type ReferenceTypeValue,
} from "@/lib/validations/reference";

type SearchParams = Record<string, string | string[] | undefined>;

type ArchiveConfig = {
  searchPlaceholder: string;
  hideGenreFilter?: boolean;
  hideAuthorFilter?: boolean;
  hidePublisherFilter?: boolean;
  hideTranslatorFilter?: boolean;
  hideCountryFilter?: boolean;
};

const ARCHIVE_SCOPE_BY_TYPE: Partial<
  Record<
    ReferenceTypeValue,
    (entity: { id: string; name: string }) => BookArchiveScope
  >
> = {
  AUTHOR: (entity) => ({ personId: entity.id, personRole: "AUTHOR" }),
  GENRE: (entity) => ({ fixedGenre: entity.name }),
  PUBLISHER: (entity) => ({ fixedPublisher: entity.name, fixedPublisherId: entity.id }),
  TRANSLATOR: (entity) => ({ personId: entity.id, personRole: "TRANSLATOR", fixedTranslator: entity.name }),
  COUNTRY: (entity) => ({ fixedCountry: entity.name }),
};

const ARCHIVE_CONFIG_BY_TYPE: Partial<
  Record<ReferenceTypeValue, ArchiveConfig>
> = {
  AUTHOR: {
    searchPlaceholder: "جست‌وجو در کتاب‌های این شخص",
    hideAuthorFilter: true,
  },
  GENRE: {
    searchPlaceholder: "جست‌وجو در کتاب‌های این ژانر",
    hideGenreFilter: true,
  },
  PUBLISHER: {
    searchPlaceholder: "جست‌وجو در کتاب‌های این ناشر",
    hidePublisherFilter: true,
  },
  TRANSLATOR: {
    searchPlaceholder: "جست‌وجو در کتاب‌های این شخص",
    hideTranslatorFilter: true,
  },
  COUNTRY: {
    searchPlaceholder: "جست‌وجو در کتاب‌های این کشور",
    hideCountryFilter: true,
  },
};

async function getRelatedMagazinePosts(
  type: ReferenceTypeValue,
  entity: { id: string; name: string; slug: string; roles: ReferenceTypeValue[] },
) {
  try {
    if (type === "AUTHOR" || entity.roles.includes("AUTHOR")) {
      return await getMagazineArticlesForAuthor(entity.id);
    }

    if (type === "GENRE") {
      return await getMagazineArticlesForGenre(entity.id);
    }

    if (type === "COUNTRY") {
      return await getMagazineArticlesForCountry(entity.id, entity.name, entity.slug);
    }

    return [];
  } catch {
    // Magazine content must never block the public reference profile.
    return [];
  }
}

const REFERENCE_HUB_META: Record<
  ReferenceTypeValue,
  { label: string; href: string | null }
> = {
  AUTHOR: { label: "نویسندگان", href: "/authors" },
  TRANSLATOR: { label: "مترجمان", href: "/translators" },
  PUBLISHER: { label: "ناشران", href: "/publishers" },
  GENRE: { label: "ژانرها", href: "/genres" },
  COUNTRY: { label: "کشورها", href: null },
};

function sanitizeImportedStoreDescription(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/^معرفی\s+و\s+خرید\s+کتاب/i.test(trimmed)) return null;
  return trimmed;
}

function sanitizeImportedStoreTitle(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/ایران[\u200c\s]?کتاب/i.test(trimmed)) return null;
  return trimmed;
}

/**
 * Shared public view for reference entities such as authors,
 * translators, publishers, countries and genres.
 */
export default async function ReferencePublicView({
  type,
  slugParam,
  searchParams,
}: {
  type: ReferenceTypeValue;
  slugParam: string;
  searchParams?: SearchParams;
}) {
  const ref = decodeURIComponent(slugParam);

  const entity = await getReferenceEntity(type, ref);

  if (!entity) {
    notFound();
  }
  if ((type === "AUTHOR" || type === "TRANSLATOR") && entity.type !== type) {
    permanentRedirect(`/${ROUTE_BY_TYPE[entity.type]}/${encodeURIComponent(entity.slug)}`);
  }

  const authorArchiveReturnPath =
    type === "AUTHOR"
      ? getSafeAuthorArchiveReturnPath(searchParams?.from)
      : null;

  if (ref !== entity.slug) {
    const returnQuery = authorArchiveReturnPath
      ? `?from=${encodeURIComponent(authorArchiveReturnPath)}`
      : "";

    permanentRedirect(
      `/${ROUTE_BY_TYPE[type]}/${encodeURIComponent(entity.slug)}${returnQuery}`,
    );
  }

  const archiveScopeFactory = ARCHIVE_SCOPE_BY_TYPE[type];
  const archiveConfig = ARCHIVE_CONFIG_BY_TYPE[type];
  const searchPlaceholder =
    type === "AUTHOR" || type === "TRANSLATOR" || type === "PUBLISHER"
      ? `جست‌وجو در کتاب‌های ${entity.name}`
      : archiveConfig?.searchPlaceholder;

  const archiveScope = archiveScopeFactory?.(entity);

  const [scopedArchiveData, magazinePosts] = await Promise.all([
    archiveScope && archiveConfig
      ? getBookArchivePageData(searchParams ?? {}, archiveScope)
      : Promise.resolve(null),

    getRelatedMagazinePosts(type, entity),
  ]);

  const description = entity.description?.trim();
  const hubMeta = REFERENCE_HUB_META[type];
  const canonicalUrl = toAbsoluteUrl(
    `/${ROUTE_BY_TYPE[entity.type]}/${encodeURIComponent(entity.slug)}`,
  );

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "قفسه", url: toAbsoluteUrl("/") },
    ...(hubMeta.href
      ? [{ name: hubMeta.label, url: toAbsoluteUrl(hubMeta.href) }]
      : []),
    { name: entity.name, url: canonicalUrl },
  ]);

  const entityJsonLd =
    type === "AUTHOR" || type === "TRANSLATOR"
      ? buildPersonJsonLd({
          name: entity.name,
          alternateName: entity.originalName,
          description: description || entity.shortDescription,
          image: entity.coverImage,
          url: canonicalUrl,
          sameAs: entity.website,
          nationality: entity.countryName,
          jobTitle: type === "AUTHOR" ? "نویسنده" : "مترجم",
        })
      : type === "PUBLISHER"
        ? buildPublisherOrganizationJsonLd({
            name: entity.name,
            alternateName: entity.originalName,
            description: description || entity.shortDescription,
            image: entity.coverImage,
            url: canonicalUrl,
            sameAs: entity.website,
          })
        : buildCollectionPageJsonLd({
            name: `کتاب‌های ${entity.name}`,
            description: description || entity.shortDescription,
            url: canonicalUrl,
            numberOfItems: scopedArchiveData?.archive.totalCount,
          });

  const hasMetaInformation = Boolean(
    entity.countryName ||
    entity.website,
  );

  return (
    <PublicShell>
      <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(breadcrumbJsonLd),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(entityJsonLd),
          }}
        />
        <nav
          aria-label="مسیر صفحه"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted-foreground sm:text-xs"
        >
          <Link href="/" className="transition-colors hover:text-foreground">
            قفسه
          </Link>
          {hubMeta.href ? (
            <>
              <ChevronLeft aria-hidden="true" className="h-3 w-3 opacity-40" />
              <Link
                href={hubMeta.href}
                className="transition-colors hover:text-foreground"
              >
                {hubMeta.label}
              </Link>
            </>
          ) : null}
          <ChevronLeft aria-hidden="true" className="h-3 w-3 opacity-40" />
          <span aria-current="page" className="font-bold text-foreground">
            {entity.name}
          </span>
        </nav>
        {/* Reference hero */}
        <section className="relative overflow-hidden rounded-[2rem] border border-border/70 bg-card/60 shadow-[0_28px_100px_-72px_rgba(0,0,0,0.75)] backdrop-blur-md">
          {/* Ambient background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(103,146,124,0.18),transparent_34%),radial-gradient(circle_at_80%_30%,rgba(103,146,124,0.12),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.03),transparent_28%)]"
          />

          {/* Subtle texture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:14px_14px]"
          />

          {/* Top highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
          />

          <div className="relative mx-auto w-full max-w-6xl px-5 py-6 sm:px-8 sm:py-8">
            <div className="flex flex-col gap-6">
              {/* Identity */}
              <header className="flex items-center gap-4 sm:gap-5">
                <div className="relative shrink-0">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2 rounded-full bg-primary/15 blur-2xl"
                  />

                  <AuthorAvatar
                    name={entity.name}
                    image={entity.coverImage}
                    sizeClassName={
                      type === "AUTHOR"
                        ? "h-20 w-20 sm:h-24 sm:w-24"
                        : "h-16 w-16 sm:h-20 sm:w-20"
                    }
                    textClassName="text-2xl"
                    iconClassName="h-8 w-8"
                    className="relative"
                  />
                </div>

                <div className="min-w-0 flex-1 text-right">
                  <h1 className="line-clamp-2 text-2xl font-black tracking-tight text-foreground sm:text-3xl md:text-[2.2rem]">
                    {entity.name}
                  </h1>

                  {entity.originalName ? (
                    <p
                      dir="ltr"
                      className="mt-1.5 w-fit text-sm font-medium text-muted-foreground sm:mt-2"
                    >
                      {entity.originalName}
                    </p>
                  ) : null}

                  {hasMetaInformation ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
                      {entity.countryName ? (
                        <span className="inline-flex items-center rounded-full border border-border/60 bg-background/55 px-3 py-1.5">
                          {entity.countryName}
                        </span>
                      ) : null}

                      {entity.website ? (
                        <a
                          href={entity.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded-full border border-border/60 bg-background/55 px-3 py-1.5 transition-colors hover:border-primary/40 hover:text-primary"
                        >
                          وب‌سایت
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </header>

              {/* Biography / description */}
              {description ? (
                <CollapsibleContent
                  className="border-t border-border/50 pt-5 sm:pt-6"
                  fadeClassName="from-card via-card/70"
                >
                  <p dir={detectTextDirection(description)} className="persian-paragraph max-w-none whitespace-pre-line break-words text-sm font-medium leading-8 text-muted-foreground sm:text-base sm:leading-9">
                    {description}
                  </p>
                </CollapsibleContent>
              ) : null}
            </div>
          </div>
        </section>

        {/* Books */}
        {scopedArchiveData && archiveConfig ? (
          <section className="mt-6">
            <BookArchiveFilters
              filters={scopedArchiveData.filters}
              options={scopedArchiveData.options}
              archive={scopedArchiveData.archive}
              showBookCount={type === "AUTHOR" || type === "TRANSLATOR"}
              searchPlaceholder={searchPlaceholder}
              hideGenreFilter={archiveConfig.hideGenreFilter}
              hideAuthorFilter={archiveConfig.hideAuthorFilter}
              hidePublisherFilter={archiveConfig.hidePublisherFilter}
              hideTranslatorFilter={archiveConfig.hideTranslatorFilter}
              hideCountryFilter={archiveConfig.hideCountryFilter}
            />
          </section>
        ) : null}

        {/* Magazine */}
        <RelatedMagazineArticles
          posts={magazinePosts}
          title={
            type === "GENRE"
              ? `مطالب مجله درباره ${entity.name}`
              : type === "COUNTRY"
                ? `ادبیات ${entity.name} در مجله قفسه`
                : "از مجله قفسه"
          }
          description={
            type === "AUTHOR"
              ? `زندگینامه، خلاصه کتاب‌ها و مطالب مرتبط با ${entity.name}`
              : type === "COUNTRY"
                ? `اطلس ادبیات، نویسندگان و خلاصه آثار مرتبط با ${entity.name}`
                : undefined
          }
        />
      </div>
    </PublicShell>
  );
}

export async function buildReferenceMetadata(
  type: ReferenceTypeValue,
  slugParam: string,
) {
  const entity = await getReferenceEntity(type, decodeURIComponent(slugParam));

  const label = REFERENCE_TYPE_LABELS[type];

  if (!entity) {
    return {
      title: `${label} یافت نشد | قفسه`,
      robots: { index: false, follow: false },
    };
  }

  const image = entity.bannerImage || entity.coverImage;
  const cleanSeoTitle = sanitizeImportedStoreTitle(entity.seoTitle);
  const cleanSeoDescription = sanitizeImportedStoreDescription(entity.seoDescription);
  const cleanShortDescription = sanitizeImportedStoreDescription(entity.shortDescription);
  const cleanDescription = sanitizeImportedStoreDescription(entity.description);

  const fallbackDescription =
    type === "AUTHOR"
      ? `معرفی ${entity.name}، فهرست آثار، کتاب‌های برگزیده و مطالب تحلیلی مرتبط در قفسه.`
      : type === "COUNTRY"
        ? `آشنایی با ادبیات و کتاب‌های ${entity.name}، نویسندگان شاخص و مطالب اطلس ادبیات در قفسه.`
        : `صفحه ${label} ${entity.name} و کتاب‌های مرتبط در قفسه.`;

  return buildPageMetadata({
    title: cleanSeoTitle || `کتاب‌های ${entity.name}`,
    description:
      cleanSeoDescription ||
      cleanShortDescription ||
      cleanDescription?.slice(0, 160) ||
      fallbackDescription,
    path: `/${ROUTE_BY_TYPE[entity.type]}/${encodeURIComponent(entity.slug)}`,
    image,
    type: type === "AUTHOR" || type === "TRANSLATOR" ? "profile" : "website",
  });
}
