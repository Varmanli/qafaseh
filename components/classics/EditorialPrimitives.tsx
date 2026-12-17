import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Feather,
  Heart,
  Landmark,
  Scale,
  ScrollText,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import {
  getAllCategories,
  getWorkAuthorName,
  PUBLICATION_STATUS_META,
  toPersianDigits,
  type ClassicalAuthor,
  type ClassicalWork,
  type LiteraryCategorySlug,
} from "@/lib/classics/catalog";
import { ClassicalBookCover } from "./ClassicalBookCover";
import { HOMEPAGE_ARTWORK } from "@/lib/classics/artwork/homepage";

export const CATEGORY_ICON_MAP: Record<LiteraryCategorySlug, LucideIcon> = {
  "epic-mythology": BookOpen,
  mysticism: Sparkles,
  "wisdom-ethics": Scale,
  romance: Heart,
  poetry: Feather,
  "history-travel": Compass,
  "tales-legends": ScrollText,
  "philosophy-politics": Landmark,
};

export function EditorialAuthorCard({
  author,
  headingLevel = "h3",
}: {
  author: ClassicalAuthor;
  headingLevel?: "h2" | "h3";
}) {
  const art = HOMEPAGE_ARTWORK[author.slug];
  const Heading = headingLevel;

  return (
    <Link
      className="home-author directory-author-card"
      href={`/classics/authors/${author.slug}`}
      aria-label={`${author.name}؛ ${author.role} — زندگی و آثار`}
    >
      <div className="home-author-copy">
        <Heading>{author.name}</Heading>
        <p>{author.role}</p>
      </div>
      <div
        className={`home-author-portrait${art ? "" : " directory-portrait-fallback"}`}
      >
        {art ? (
          <Image
            src={art.src}
            alt={art.alt}
            fill
            sizes="(max-width: 640px) 45vw, 180px"
          />
        ) : (
          <div className="directory-stone-mark" aria-hidden="true">
            <BookOpen strokeWidth={1.25} />
            <span>پروندهٔ ادبی</span>
          </div>
        )}
      </div>
    </Link>
  );
}

export function EditorialBookCover({ work }: { work: ClassicalWork }) {
  const author = getWorkAuthorName(work);
  const statusLabel = PUBLICATION_STATUS_META[work.status].shortLabel;
  const label = `${work.title}، ${author} — معرفی اثر؛ ${statusLabel}`;

  return (
    <Link
      className="home-book directory-book-card"
      href={`/classics/works/${work.slug}`}
      aria-label={label}
      title={label}
    >
      <ClassicalBookCover work={work} />
    </Link>
  );
}

export function CategoryIconStrip({
  activeSlug,
  ariaLabel = "جهان‌های ادبی قفسه کهن",
}: {
  activeSlug?: LiteraryCategorySlug;
  ariaLabel?: string;
}) {
  const categories = getAllCategories();

  return (
    <nav className="home-categories editorial-category-strip" aria-label={ariaLabel}>
      {categories.map((category) => {
        const Icon = CATEGORY_ICON_MAP[category.slug];
        const isActive = activeSlug === category.slug;
        return (
          <Link
            key={category.slug}
            href={`/classics/categories/${category.slug}`}
            aria-current={isActive ? "page" : undefined}
            className={isActive ? "is-active" : undefined}
          >
            <Icon size={28} strokeWidth={1.45} aria-hidden="true" />
            <span>{category.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function getPageNumbers(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function EditorialPagination({
  page,
  pageCount,
  buildHref,
  ariaLabel = "صفحه‌بندی نتایج",
}: {
  page: number;
  pageCount: number;
  buildHref: (targetPage: number) => string;
  ariaLabel?: string;
}) {
  if (pageCount <= 1) return null;
  const pages = getPageNumbers(page, pageCount);

  return (
    <nav className="directory-pagination" aria-label={ariaLabel}>
      {page > 1 ? (
        <Link
          href={buildHref(page - 1)}
          scroll={false}
          rel="prev"
          className="directory-page-nav"
        >
          <ArrowRight size={16} aria-hidden="true" />
          <span>قبلی</span>
        </Link>
      ) : (
        <span className="directory-page-nav is-disabled" aria-disabled="true">
          <ArrowRight size={16} aria-hidden="true" />
          <span>قبلی</span>
        </span>
      )}

      <div className="directory-page-numbers">
        {pages.map((entry, idx) =>
          entry === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="directory-page-ellipsis"
              aria-hidden="true"
            >
              …
            </span>
          ) : entry === page ? (
            <span
              key={entry}
              className="directory-page-num is-active"
              aria-current="page"
            >
              {toPersianDigits(entry)}
            </span>
          ) : (
            <Link
              key={entry}
              href={buildHref(entry)}
              scroll={false}
              className="directory-page-num"
              aria-label={`صفحهٔ ${toPersianDigits(entry)}`}
            >
              {toPersianDigits(entry)}
            </Link>
          ),
        )}
      </div>

      {page < pageCount ? (
        <Link
          href={buildHref(page + 1)}
          scroll={false}
          rel="next"
          className="directory-page-nav"
        >
          <span>بعدی</span>
          <ArrowLeft size={16} aria-hidden="true" />
        </Link>
      ) : (
        <span className="directory-page-nav is-disabled" aria-disabled="true">
          <span>بعدی</span>
          <ArrowLeft size={16} aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
