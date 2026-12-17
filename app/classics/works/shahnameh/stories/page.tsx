import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import Form from "next/form";
import { notFound } from "next/navigation";
import { ArrowLeft, RotateCcw, Search, X } from "lucide-react";
import { EditorialMediaImage } from "@/components/classics/EditorialMediaImage";
import { EditorialPagination } from "@/components/classics/EditorialPrimitives";
import { EmptyState } from "@/components/classics/EmptyState";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import { getWorkBySlug, toPersianDigits } from "@/lib/classics/catalog";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import {
  parseArchiveParams,
  searchStoriesArchive,
  type StorySort,
} from "@/lib/classics/ferdowsi/archive-search";
import { readStories } from "@/lib/classics/ferdowsi/story-store";
import { publicEdition } from "@/lib/classics/text/store";

export const metadata: Metadata = {
  title: "داستان‌های شاهنامه | شاهنامه‌سرا",
  description:
    "مجموعهٔ داستان‌ها و روایت‌های شاهنامهٔ فردوسی؛ از دورهٔ اساطیری تا پهلوانی و تاریخ.",
  alternates: { canonical: "/classics/works/shahnameh/stories" },
};

export const dynamic = "force-dynamic";

const ERA_FILTERS = ["پیشدادیان", "کیانیان", "اساطیری"] as const;

function buildStoriesHref(params: {
  search?: string;
  era?: string;
  sort?: string;
  page?: number;
}) {
  const sp = new URLSearchParams();
  if (params.search?.trim()) sp.set("search", params.search.trim());
  if (params.era) sp.set("era", params.era);
  if (params.sort && params.sort !== "order") sp.set("sort", params.sort);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  return sp.size ? `${SHAHNAMEH_ROUTES.stories}?${sp}` : SHAHNAMEH_ROUTES.stories;
}

export default async function ShahnamehStoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const work = getWorkBySlug("shahnameh");
  if (!work) notFound();

  const [stories, params, textEdition] = await Promise.all([
    readStories().catch(() => []),
    searchParams,
    publicEdition("shahnameh"),
  ]);

  const parsed = parseArchiveParams(params);
  const activeEra = parsed.era[0] ?? "";
  const sort: StorySort = ["order", "newest", "popular", "reading-time"].includes(
    parsed.sort,
  )
    ? (parsed.sort as StorySort)
    : "order";

  const result = searchStoriesArchive(stories, {
    character: parsed.character,
    cursor: parsed.cursor,
    era: parsed.era,
    length: parsed.length,
    page: parsed.page,
    search: parsed.search,
    sort,
    theme: parsed.theme,
  });

  const hasFilters = Boolean(parsed.search || activeEra || parsed.character.length);

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="stories"
      hasAuthorizedOriginalText={Boolean(textEdition)}
      breadcrumbsTail={[{ label: "داستان‌ها" }]}
    >
      <div className="work-hub-page">
        <header className="search-editorial-header shahnameh-story-banner">
          <div className="shahnameh-story-banner-art"><Image src="/classics/artwork/shahnameh-periods/mythic.webp" alt="پیکرهٔ سنگی الهام‌گرفته از جهان اساطیری شاهنامه" fill sizes="(max-width:600px) 130px, 240px" preload /></div>
          <h1 className="search-editorial-title">روایت روان شاهنامه</h1>
          <p className="search-editorial-subtitle">
            داستان‌های شاهنامه به نثر؛ به ترتیب روایت، از آغاز تا پایان.
          </p>
        </header>

        {/* Approved directory search & period filter bar */}
        <div className="directory-controls">
          <Form
            action={SHAHNAMEH_ROUTES.stories}
            scroll={false}
            key={`${parsed.search}-${activeEra}`}
            className="directory-search-row"
            role="search"
            aria-label="جست‌وجو در داستان‌های شاهنامه"
          >
            {activeEra ? (
              <input type="hidden" name="era" value={activeEra} />
            ) : null}

            <div className="directory-search-box">
              <Search
                className="directory-search-icon"
                size={18}
                aria-hidden="true"
              />
              <input
                type="search"
                name="search"
                defaultValue={parsed.search}
                maxLength={120}
                placeholder="جست‌وجوی عنوان داستان یا نام شخصیت..."
                aria-label="جست‌وجوی داستان در شاهنامه"
              />
              {parsed.search ? (
                <Link
                  href={buildStoriesHref({ era: activeEra, sort })}
                  scroll={false}
                  className="directory-clear-q"
                  aria-label="پاک کردن عبارت جست‌وجو"
                >
                  <X size={15} aria-hidden="true" />
                </Link>
              ) : null}
              <button type="submit" className="directory-search-btn">
                <span>جست‌وجو</span>
                <ArrowLeft size={15} aria-hidden="true" />
              </button>
            </div>
          </Form>

          <div className="directory-chips-row">
            <nav className="directory-chips" aria-label="فیلتر بر اساس دوره">
              <Link
                href={buildStoriesHref({ search: parsed.search, sort })}
                scroll={false}
                aria-current={!activeEra ? "true" : undefined}
                className={`directory-chip${!activeEra ? " is-active" : ""}`}
              >
                همهٔ دوره‌ها
              </Link>
              {ERA_FILTERS.map((era) => {
                const active = activeEra === era;
                return (
                  <Link
                    key={era}
                    href={buildStoriesHref({
                      search: parsed.search,
                      era,
                      sort,
                    })}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    className={`directory-chip${active ? " is-active" : ""}`}
                  >
                    {era}
                  </Link>
                );
              })}
            </nav>

            {hasFilters ? (
              <Link
                href={SHAHNAMEH_ROUTES.stories}
                scroll={false}
                className="directory-reset"
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>بازنشانی</span>
              </Link>
            ) : null}
          </div>
        </div>

        {/* Curated landscape story cards */}
        {result.items.length > 0 ? (
          <>
            <div className="shahnameh-narrative-list">
              {result.items.map((story, index) => (
                <Link
                  key={story.id}
                  href={SHAHNAMEH_ROUTES.story(story.slug)}
                  className="editorial-story-card shahnameh-narrative-card"
                >
                  <div className="editorial-story-media">
                    <EditorialMediaImage
                      src={story.coverImage}
                      alt={story.title}
                      label={story.title}
                      variant="story"
                    />
                  </div>
                  <div className="editorial-story-body">
                    <span className="shahnameh-story-index">{toPersianDigits((result.page - 1) * result.pageSize + index + 1)}</span><h2>{story.title}</h2>
                    {story.subtitle ? (
                      <p className="editorial-story-subtitle">
                        {story.subtitle}
                      </p>
                    ) : null}
                    {story.shortDescription ? <p className="shahnameh-story-description">{story.shortDescription}</p> : null}
                    <span className="shahnameh-story-read">خواندن روایت<ArrowLeft size={16} aria-hidden="true" /></span>
                  </div>
                </Link>
              ))}
            </div>

            <EditorialPagination
              page={result.page}
              pageCount={result.totalPages}
              buildHref={(p) =>
                buildStoriesHref({
                  search: parsed.search,
                  era: activeEra,
                  sort,
                  page: p,
                })
              }
              ariaLabel="صفحه‌بندی داستان‌های شاهنامه"
            />
          </>
        ) : (
          <EmptyState
            className="directory-empty"
            title="داستانی با این مشخصات پیدا نشد"
            description="عبارت جست‌وجو یا دورهٔ انتخاب‌شده را تغییر دهید."
            actionLabel="مشاهده همه داستان‌ها"
            actionHref={SHAHNAMEH_ROUTES.stories}
          />
        )}
      </div>
    </LiteraryWorkShell>
  );
}
