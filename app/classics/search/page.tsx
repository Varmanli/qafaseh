import { ClassicalBookCover } from "@/components/classics/ClassicalBookCover";
import type { Metadata } from "next";
import Link from "next/link";
import Form from "next/form";
import { ArrowLeft, RotateCcw, Search, X } from "lucide-react";
import { Breadcrumbs } from "@/components/classics/Breadcrumbs";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { EmptyState } from "@/components/classics/EmptyState";
import {
  CATEGORY_ICON_MAP,
  CategoryIconStrip,
  EditorialAuthorCard,
  EditorialBookCover,
  EditorialPagination,
} from "@/components/classics/EditorialPrimitives";
import {
  getWorkAuthorName,
  PUBLICATION_STATUS_META,
  TEXT_FORM_LABELS,
  toPersianDigits,
  type ClassicalWork,
  type LiteraryCategory,
} from "@/lib/classics/catalog";
import {
  MAX_SEARCH_QUERY_LENGTH,
  resolveClassicalSearch,
  searchPageHref,
  type SearchPageParams,
  type SearchResultType,
} from "@/lib/classics/catalog/search";
import "@/app/classics/homepage.css";
import "@/app/classics/directory.css";
import "@/app/classics/editorial-pages.css";

export const metadata: Metadata = {
  title: "جست‌وجو در قفسه کهن",
  description:
    "در میان آثار، شاعران، نویسندگان و جهان‌های ادبی قفسه کهن جست‌وجو کنید.",
  alternates: { canonical: "/classics/search" },
};

export const dynamic = "force-dynamic";

const RESULT_TYPE_TABS: Array<{ key: SearchResultType; label: string }> = [
  { key: "all", label: "همه نتایج" },
  { key: "works", label: "آثار" },
  { key: "authors", label: "شاعران و نویسندگان" },
  { key: "categories", label: "جهان‌های ادبی" },
];

function CategorySearchCard({ category }: { category: LiteraryCategory }) {
  const Icon = CATEGORY_ICON_MAP[category.slug];
  return (
    <Link
      href={`/classics/categories/${category.slug}`}
      className="search-category-item"
    >
      <span className="search-category-icon" aria-hidden="true">
        <Icon size={21} strokeWidth={1.6} />
      </span>
      <div className="search-category-body">
        <h3>{category.title}</h3>
        <p>{category.shortDescription}</p>
      </div>
    </Link>
  );
}

function CompactWorkSearchRow({ work }: { work: ClassicalWork }) {
  const author = getWorkAuthorName(work);
  const formLabel = TEXT_FORM_LABELS[work.textForm];
  const statusLabel = PUBLICATION_STATUS_META[work.status].shortLabel;

  return (
    <Link
      href={`/classics/works/${work.slug}`}
      className="search-work-row"
      aria-label={`${work.title}، ${author} — معرفی اثر؛ ${statusLabel}`}
    >
      <div className="search-stone-mini"><ClassicalBookCover work={work} sizes="68px" /></div>
      <div className="search-work-row-body">
        <h3>{work.title}</h3>
        <p className="search-work-row-author">
          {author} · {formLabel}
        </p>
        <p className="search-work-row-desc">{work.shortDescription}</p>
      </div>
      <ArrowLeft
        size={17}
        aria-hidden="true"
        className="search-work-row-arrow"
      />
    </Link>
  );
}

export default async function ClassicalSearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchPageParams>;
}) {
  const params = await searchParams;
  const state = resolveClassicalSearch(params);
  const { filters, counts, hasQuery, invalidQuery } = state;

  const activeCount = counts[filters.type];
  const ferdowsiHref = filters.q
    ? `/classics/works/shahnameh/search?q=${encodeURIComponent(filters.q)}`
    : "/classics/works/shahnameh/search";

  return (
    <ClassicalShell directory>
      <div className="classical-search-page">
        <header className="search-editorial-header">
          <Breadcrumbs
            className="search-breadcrumbs"
            items={[
              { label: "قفسه", href: "/" },
              { label: "قفسه کهن", href: "/classics" },
              { label: "جست‌وجو" },
            ]}
          />
          <h1 className="search-editorial-title">جست‌وجو در قفسه کهن</h1>
          <p className="search-editorial-subtitle">
            در میان آثار، شاعران، داستان‌ها و متون ادبی جست‌وجو کنید.
          </p>
        </header>

        {/* Primary search input & supported type filters */}
        <section className="search-main-panel" aria-label="جست‌وجو و فیلتر نتایج">
          <Form
            action="/classics/search"
            scroll={false}
            key={`${filters.q}-${filters.type}`}
            className="search-main-form"
            role="search"
            aria-label="جست‌وجو در قفسه کهن"
          >
            {filters.type !== "all" ? (
              <input type="hidden" name="type" value={filters.type} />
            ) : null}

            <div className="search-main-box">
              <Search
                className="search-main-icon"
                size={19}
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                defaultValue={filters.q}
                maxLength={MAX_SEARCH_QUERY_LENGTH}
                placeholder="نام اثر، شاعر، داستان یا عبارت موردنظر را وارد کنید..."
                aria-label="نام اثر، شاعر، داستان یا عبارت موردنظر را وارد کنید"
              />
              {filters.q ? (
                <Link
                  href="/classics/search"
                  scroll={false}
                  className="directory-clear-q"
                  aria-label="پاک کردن عبارت جست‌وجو"
                >
                  <X size={16} aria-hidden="true" />
                </Link>
              ) : null}
              <button type="submit" className="search-main-submit">
                <span>جست‌وجو</span>
                <ArrowLeft size={16} aria-hidden="true" />
              </button>
            </div>
          </Form>

          {hasQuery && !invalidQuery ? (
            <>
              <div className="directory-chips-row">
                <nav
                  className="directory-chips"
                  aria-label="فیلتر بر اساس نوع نتیجه"
                >
                  {RESULT_TYPE_TABS.map((tab) => {
                    const active = filters.type === tab.key;
                    const count = counts[tab.key];
                    return (
                      <Link
                        key={tab.key}
                        href={searchPageHref(
                          { q: filters.q, type: tab.key },
                          1,
                        )}
                        scroll={false}
                        aria-current={active ? "true" : undefined}
                        className={`directory-chip${active ? " is-active" : ""}`}
                      >
                        <span>{tab.label}</span>
                        <span className="search-filter-chip-count">
                          ({toPersianDigits(count)})
                        </span>
                      </Link>
                    );
                  })}
                </nav>

                {filters.type !== "all" || filters.q ? (
                  <Link
                    href="/classics/search"
                    scroll={false}
                    className="directory-reset"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>بازنشانی</span>
                  </Link>
                ) : null}
              </div>

              <div className="search-meta-row">
                <p className="search-query-summary">
                  {activeCount > 0 ? (
                    <>
                      <strong>{toPersianDigits(activeCount)}</strong> نتیجه برای
                      «<strong>{filters.q}</strong>»
                    </>
                  ) : (
                    <>
                      نتیجه‌ای برای «<strong>{filters.q}</strong>» یافت نشد
                    </>
                  )}
                </p>
                <Link href={ferdowsiHref} className="search-ferdowsi-link">
                  <span>جست‌وجوی تخصصی در روایت‌ها و ناموران شاهنامه</span>
                  <ArrowLeft size={14} aria-hidden="true" />
                </Link>
              </div>
            </>
          ) : (
            <div className="search-meta-row">
              <p className="search-discovery-note">
                می‌توانید بر اساس نام اثر، نام یا لقب شاعر و نویسنده، یا عنوان
                جهان‌های هشت‌گانهٔ ادب پارسی جست‌وجو کنید.
              </p>
              <Link href={ferdowsiHref} className="search-ferdowsi-link">
                <span>جست‌وجو در روایت‌ها و ناموران شاهنامه</span>
                <ArrowLeft size={14} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* State 1: Invalid query (exceeds max length) */}
        {invalidQuery ? (
          <section className="search-notice-box" aria-live="polite">
            <h2>عبارت جست‌وجو بیش از حد مجاز است</h2>
            <p>
              لطفاً عبارت کوتاه‌تری (حداکثر{" "}
              {toPersianDigits(MAX_SEARCH_QUERY_LENGTH)} نویسه) وارد کنید و
              دوباره جست‌وجو نمایید.
            </p>
            <Link href="/classics/search" className="home-button home-primary">
              <span>شروع جست‌وجوی تازه</span>
              <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          </section>
        ) : !hasQuery ? (
          /* State 2: Initial clean discovery state */
          <div className="search-sections-stack">
            <section aria-label="جهان‌های ادبی">
              <div className="search-section-heading">
                <h2>جهان‌های ادبی</h2>
                <Link href="/classics#literary-worlds">
                  <span>نمای کلی</span>
                  <ArrowLeft size={15} aria-hidden="true" />
                </Link>
              </div>
              <CategoryIconStrip ariaLabel="مرور بر اساس جهان‌های ادبی" />
            </section>

            <section aria-label="آثار شاخص">
              <div className="search-section-heading">
                <h2>آثار شاخص</h2>
                <Link href="/classics/works">
                  <span>مشاهده همه آثار</span>
                  <ArrowLeft size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className="home-book-grid directory-works-grid">
                {state.discovery.featuredWorks.map((work) => (
                  <EditorialBookCover key={work.id} work={work} />
                ))}
              </div>
            </section>

            <section aria-label="بزرگان ادب پارسی">
              <div className="search-section-heading">
                <h2>بزرگان ادب پارسی</h2>
                <Link href="/classics/authors">
                  <span>مشاهده همه نویسندگان</span>
                  <ArrowLeft size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className="home-author-grid directory-authors-grid">
                {state.discovery.featuredAuthors.map((author) => (
                  <EditorialAuthorCard key={author.id} author={author} />
                ))}
              </div>
              <p className="home-art-caption">
                چهره‌ها برداشت هنری از شاعران‌اند و بازنمایی تاریخی نیستند.
              </p>
            </section>
          </div>
        ) : activeCount === 0 ? (
          /* State 3: No results */
          <EmptyState
            className="directory-empty"
            title="نتیجه‌ای پیدا نشد"
            description="عبارت دیگری را امتحان کنید یا فیلترهای جست‌وجو را تغییر دهید."
            actionLabel={
              filters.type !== "all"
                ? "نمایش همه نتایج"
                : "بازنشانی جست‌وجو"
            }
            actionHref={
              filters.type !== "all"
                ? searchPageHref({ q: filters.q, type: "all" }, 1)
                : "/classics/search"
            }
          />
        ) : (
          /* State 4: Search results */
          <div className="search-sections-stack">
            {state.categories.length > 0 ? (
              <section aria-label="نتایج جهان‌های ادبی">
                <div className="search-section-heading">
                  <h2>
                    جهان‌های ادبی ({toPersianDigits(counts.categories)})
                  </h2>
                  {filters.type === "all" && counts.categories > 4 ? (
                    <Link
                      href={searchPageHref(
                        { q: filters.q, type: "categories" },
                        1,
                      )}
                      scroll={false}
                    >
                      <span>فیلتر جهان‌های ادبی</span>
                      <ArrowLeft size={15} aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
                <div className="search-category-grid">
                  {state.categories.map((category) => (
                    <CategorySearchCard
                      key={category.slug}
                      category={category}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {state.works.length > 0 ? (
              <section aria-label="نتایج آثار ادبی">
                <div className="search-section-heading">
                  <h2>آثار ({toPersianDigits(counts.works)})</h2>
                  {filters.type === "all" && counts.works > state.works.length ? (
                    <Link
                      href={searchPageHref({ q: filters.q, type: "works" }, 1)}
                      scroll={false}
                    >
                      <span>مشاهده همه آثار ({toPersianDigits(counts.works)})</span>
                      <ArrowLeft size={15} aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>

                {filters.type === "works" ? (
                  /* Book-only grid: follow approved works-directory rule (no repeated titles under covers) */
                  <div className="home-book-grid directory-works-grid">
                    {state.works.map((work) => (
                      <EditorialBookCover key={work.id} work={work} />
                    ))}
                  </div>
                ) : (
                  /* Mixed results: compact horizontal rows with miniature cover */
                  <div className="search-work-rows">
                    {state.works.map((work) => (
                      <CompactWorkSearchRow key={work.id} work={work} />
                    ))}
                  </div>
                )}
              </section>
            ) : null}

            {state.authors.length > 0 ? (
              <section aria-label="نتایج شاعران و نویسندگان">
                <div className="search-section-heading">
                  <h2>
                    شاعران و نویسندگان ({toPersianDigits(counts.authors)})
                  </h2>
                  {filters.type === "all" &&
                  counts.authors > state.authors.length ? (
                    <Link
                      href={searchPageHref(
                        { q: filters.q, type: "authors" },
                        1,
                      )}
                      scroll={false}
                    >
                      <span>
                        مشاهده همه نویسندگان ({toPersianDigits(counts.authors)})
                      </span>
                      <ArrowLeft size={15} aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
                <div className="home-author-grid directory-authors-grid">
                  {state.authors.map((author) => (
                    <EditorialAuthorCard key={author.id} author={author} />
                  ))}
                </div>
              </section>
            ) : null}

            <EditorialPagination
              page={state.page}
              pageCount={state.pageCount}
              buildHref={(targetPage) => searchPageHref(filters, targetPage)}
              ariaLabel="صفحه‌بندی نتایج جست‌وجو"
            />
          </div>
        )}
      </div>
    </ClassicalShell>
  );
}
