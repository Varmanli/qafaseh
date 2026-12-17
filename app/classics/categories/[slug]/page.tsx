import { ClassicalBookCover } from "@/components/classics/ClassicalBookCover";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Breadcrumbs } from "@/components/classics/Breadcrumbs";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { EmptyState } from "@/components/classics/EmptyState";
import {
  CATEGORY_ICON_MAP,
  CategoryIconStrip,
  EditorialAuthorCard,
  EditorialBookCover,
} from "@/components/classics/EditorialPrimitives";
import {
  CATEGORY_SCULPTURE_ARTWORK,
  HOMEPAGE_ARTWORK,
} from "@/lib/classics/artwork/homepage";
import {
  CATEGORY_SLUGS,
  getAllCategories,
  getAuthorsByCategory,
  getCategoryBySlug,
  getWorkAuthorName,
  getWorkBySlug,
  getWorksByCategory,
  toPersianDigits,
  type ClassicalAuthor,
  type ClassicalWork,
  type LiteraryCategorySlug,
} from "@/lib/classics/catalog";
import "@/app/classics/homepage.css";
import "@/app/classics/directory.css";
import "@/app/classics/editorial-pages.css";

export const dynamic = "force-dynamic";

const FEATURED_WORK_BY_CATEGORY: Record<LiteraryCategorySlug, string> = {
  "epic-mythology": "shahnameh",
  mysticism: "mantiq-al-tayr",
  "wisdom-ethics": "golestan",
  romance: "khosrow-va-shirin",
  poetry: "divan-hafez",
  "history-travel": "tarikh-beyhaqi",
  "tales-legends": "samak-e-ayyar",
  "philosophy-politics": "siyasatnameh",
};

function deduplicateById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const unique: T[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      unique.push(item);
    }
  }
  return unique;
}

export function generateStaticParams() {
  return CATEGORY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) {
    return { title: "جهان ادبی یافت نشد | قفسه کهن" };
  }

  return {
    title: `${category.title} | قفسه کهن`,
    description: category.shortDescription,
    alternates: { canonical: `/classics/categories/${category.slug}` },
    openGraph: {
      title: `${category.title} | قفسه کهن`,
      description: category.shortDescription,
      url: `/classics/categories/${category.slug}`,
      locale: "fa_IR",
      type: "website",
    },
  };
}

export default async function LiteraryCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  const works: ClassicalWork[] = deduplicateById(
    getWorksByCategory(category.slug),
  );
  const authors: ClassicalAuthor[] = deduplicateById(
    getAuthorsByCategory(category.slug),
  );

  const featuredSlug = FEATURED_WORK_BY_CATEGORY[category.slug];
  const featuredWork =
    works.find((w) => w.slug === featuredSlug) ??
    getWorkBySlug(featuredSlug) ??
    works[0];

  const allCategories = getAllCategories();
  const currentIndex = allCategories.findIndex(
    (item) => item.slug === category.slug,
  );
  const relatedCategories = [
    ...allCategories.slice(currentIndex + 1),
    ...allCategories.slice(0, Math.max(0, currentIndex)),
  ].slice(0, 4);

  const CategoryIcon = CATEGORY_ICON_MAP[category.slug];
  const introArt = CATEGORY_SCULPTURE_ARTWORK[category.slug];
  const hasAnyAuthorPortrait = authors.some((a) =>
    Boolean(HOMEPAGE_ARTWORK[a.slug]),
  );

  return (
    <ClassicalShell activeCategorySlug={category.slug} directory>
      <div className="classical-category-page">
        {/* Section A — Breadcrumb navigation */}
        <div className="category-breadcrumbs-bar">
          <Breadcrumbs
            items={[
              { label: "قفسه", href: "/" },
              { label: "قفسه کهن", href: "/classics" },
              { label: category.title },
            ]}
          />
        </div>

        {/* Section B — Compact two-column editorial introduction */}
        <section
          className="category-intro"
          aria-labelledby="category-page-title"
        >
          <div className="category-intro-copy">
            <p className="category-intro-eyebrow">
              <CategoryIcon size={18} strokeWidth={1.7} aria-hidden="true" />
              <span>
                جهان ادبی · تالار {toPersianDigits(category.order)} از ۸
              </span>
            </p>
            <h1 id="category-page-title">{category.title}</h1>
            <p className="category-intro-desc">{category.shortDescription}</p>
            <div className="category-intro-actions">
              <a
                href="#category-works"
                className="home-button home-primary"
              >
                <span>مشاهده آثار این جهان</span>
                <ArrowLeft size={16} aria-hidden="true" />
              </a>
              <Link
                href={`/classics/works?category=${category.slug}`}
                className="home-button home-secondary"
              >
                جست‌وجو و فیلتر آثار
              </Link>
            </div>
          </div>

          <div
            className={`category-intro-art${introArt.isWide ? " is-wide" : ""}`}
          >
            <span className="category-intro-geometry" aria-hidden="true" />
            <Image
              src={introArt.src}
              alt={introArt.alt}
              fill
              sizes="(max-width: 640px) 80vw, 36vw"
              priority
            />
          </div>
        </section>

        {/* Section C — Literary category navigation strip */}
        <CategoryIconStrip
          activeSlug={category.slug}
          ariaLabel="جابه‌جایی میان جهان‌های هشت‌گانهٔ ادب پارسی"
        />

        {/* Section D — Featured literary work */}
        {featuredWork ? (
          <section
            className="category-featured-banner"
            aria-labelledby="category-featured-title"
          >
            <div className="category-featured-cover-stage">
              <div className="category-featured-stone"><ClassicalBookCover work={featuredWork} sizes="150px" /></div>
            </div>

            <div className="category-featured-copy">
              <span className="home-tag">اثر شاخص</span>
              <h2 id="category-featured-title">{featuredWork.title}</h2>
              <p className="category-featured-author">
                {getWorkAuthorName(featuredWork)}
              </p>
              <p className="category-featured-desc">
                {featuredWork.shortDescription}
              </p>
            </div>

            <div className="category-featured-action">
              <Link
                href={`/classics/works/${featuredWork.slug}`}
                className="home-button home-primary"
              >
                <span>
                  {featuredWork.slug === "shahnameh"
                    ? "ورود به شاهنامه‌سرا"
                    : "آشنایی با اثر"}
                </span>
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>
        ) : null}

        {/* Section E — Related literary works (cover-only bookshelf grid) */}
        <section
          id="category-works"
          className="category-section"
          aria-labelledby="category-works-heading"
        >
          <div className="home-section-heading">
            <h2 id="category-works-heading">آثار این جهان ادبی</h2>
            <Link href={`/classics/works?category=${category.slug}`}>
              <span>مشاهده در فهرست کل آثار</span>
              <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          </div>

          {works.length > 0 ? (
            <div className="home-book-grid directory-works-grid category-works-grid">
              {works.map((work) => (
                <EditorialBookCover key={work.id} work={work} />
              ))}
            </div>
          ) : (
            <EmptyState
              className="directory-empty"
              title={`اثری در جهان «${category.title}» ثبت نشده است`}
              description="فهرست آثار این جهان ادبی به‌تدریج تکمیل خواهد شد."
              actionLabel="مشاهده همه آثار"
              actionHref="/classics/works"
            />
          )}
        </section>

        {/* Section F — Related authors */}
        {authors.length > 0 ? (
          <section
            id="category-authors"
            className="category-section"
            aria-labelledby="category-authors-heading"
          >
            <div className="home-section-heading">
              <h2 id="category-authors-heading">بزرگان این جهان ادبی</h2>
              <Link href={`/classics/authors?category=${category.slug}`}>
                <span>مشاهده در فهرست نویسندگان</span>
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="home-author-grid directory-authors-grid">
              {authors.map((author) => (
                <EditorialAuthorCard key={author.id} author={author} />
              ))}
            </div>

            {hasAnyAuthorPortrait || introArt.isPortrait ? (
              <p className="home-art-caption">
                چهره‌ها برداشت هنری از شاعران‌اند و بازنمایی تاریخی نیستند.
              </p>
            ) : null}
          </section>
        ) : null}

        {/* Section G — Compact category discovery */}
        {relatedCategories.length > 0 ? (
          <section
            className="category-discovery-strip"
            aria-labelledby="category-discovery-heading"
          >
            <div className="search-section-heading">
              <h2 id="category-discovery-heading">دیگر جهان‌های ادبی</h2>
              <Link href="/classics#literary-worlds">
                <span>همه جهان‌های ادبی</span>
                <ArrowLeft size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="category-discovery-grid">
              {relatedCategories.map((item) => {
                const Icon = CATEGORY_ICON_MAP[item.slug];
                return (
                  <Link
                    key={item.slug}
                    href={`/classics/categories/${item.slug}`}
                    className="search-category-item"
                  >
                    <span className="search-category-icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.6} />
                    </span>
                    <div className="search-category-body">
                      <h3>{item.title}</h3>
                      <p>{item.shortDescription}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </ClassicalShell>
  );
}
