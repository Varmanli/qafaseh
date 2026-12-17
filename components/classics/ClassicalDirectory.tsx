import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import {
  toPersianDigits,
  type ClassicalAuthor,
  type ClassicalWork,
} from "@/lib/classics/catalog";
import {
  authorsDirectory,
  directoryPageHref,
  worksDirectory,
  type DirectorySearchParams,
} from "@/lib/classics/catalog/directory";
import { HOMEPAGE_ARTWORK } from "@/lib/classics/artwork/homepage";
import { EditorialBookCover } from "./EditorialPrimitives";
import { DirectoryToolbar } from "./DirectoryToolbar";
import { Breadcrumbs } from "./Breadcrumbs";
import { EmptyState } from "./EmptyState";

type Filters = ReturnType<typeof authorsDirectory>["filters"];

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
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

function DirectoryAuthorCard({ author }: { author: ClassicalAuthor }) {
  const art = HOMEPAGE_ARTWORK[author.slug];
  return (
    <Link
      className="home-author directory-author-card"
      href={`/classics/authors/${author.slug}`}
      aria-label={`${author.name}؛ ${author.role} — زندگی و آثار`}
    >
      <div className="home-author-copy">
        <h2>{author.name}</h2>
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

function DirectoryPagination({
  path,
  filters,
  page,
  pageCount,
}: {
  path: string;
  filters: Filters;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;
  const pages = getPageNumbers(page, pageCount);

  return (
    <nav className="directory-pagination" aria-label="صفحه‌بندی فهرست">
      {page > 1 ? (
        <Link
          href={directoryPageHref(path, filters, page - 1)}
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
              href={directoryPageHref(path, filters, entry)}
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
          href={directoryPageHref(path, filters, page + 1)}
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

export function ClassicalDirectory({
  kind,
  searchParams,
}: {
  kind: "authors" | "works";
  searchParams: DirectorySearchParams;
}) {
  const isAuthors = kind === "authors";
  const result = isAuthors
    ? authorsDirectory(searchParams)
    : worksDirectory(searchParams);
  const path = `/classics/${kind}`;
  const title = isAuthors ? "شاعران و نویسندگان" : "همه آثار";

  return (
    <div className={`directory-container directory-${kind}`}>
      <header className="directory-header">
        <Breadcrumbs
          className="directory-breadcrumbs"
          items={[
            { label: "قفسه", href: "/" },
            { label: "قفسه کهن", href: "/classics" },
            { label: title },
          ]}
        />
        <h1 id="directory-title" className="sr-only">
          {title}
        </h1>
      </header>

      <DirectoryToolbar key={JSON.stringify(result.filters)} kind={kind} filters={result.filters} />

      <section
        id="directory-results"
        className="directory-results"
        aria-label={isAuthors ? "فهرست نویسندگان" : "فهرست آثار"}
      >
        {result.total ? (
          <>
            {isAuthors ? (
              <div className="home-author-grid directory-authors-grid">
                {(result.items as ClassicalAuthor[]).map((author) => (
                  <DirectoryAuthorCard key={author.id} author={author} />
                ))}
              </div>
            ) : (
              <div className="home-book-grid directory-works-grid">
                {(result.items as ClassicalWork[]).map((work) => (
                  <EditorialBookCover key={work.id} work={work} />
                ))}
              </div>
            )}

            <DirectoryPagination
              path={path}
              filters={result.filters}
              page={result.page}
              pageCount={result.pageCount}
            />
          </>
        ) : (
          <EmptyState
            className="directory-empty"
            title="نتیجه‌ای پیدا نشد"
            description="عبارت جست‌وجو یا فیلترهای انتخاب‌شده را تغییر دهید."
            actionLabel="بازنشانی فیلترها"
            actionHref={path}
          />
        )}
      </section>
    </div>
  );
}
