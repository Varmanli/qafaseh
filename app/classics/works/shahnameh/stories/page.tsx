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
import { normalizePersian, parseArchiveParams } from "@/lib/classics/ferdowsi/archive-search";
import { editionSections, publicEdition, sectionHref, sectionReaderContent, type Section } from "@/lib/classics/text/store";

export const metadata: Metadata = {
  title: "روایت روان شاهنامه | شاهنامه‌سرا",
  description: "هر بخش شاهنامهٔ فردوسی را به زبان امروز، همراه با تصویر و متن اصلی بخوانید.",
  alternates: { canonical: "/classics/works/shahnameh/stories" },
};

export const dynamic = "force-dynamic";

const ERA_STARTS = new Map([
  ["shahname/aghaz", "آغاز کتاب"],
  ["shahname/qmars", "پیشدادیان"],
  ["shahname/kqobad", "کیانیان"],
  ["shahname/darab", "تاریخی"],
]);
const ERA_FILTERS = [...ERA_STARTS.values()];
const PAGE_SIZE = 12;

function findNarratives(sections: Section[], search: string, activeEra: string, requestedPage: number) {
  const query = normalizePersian(search).replaceAll(" ", "");
  const chapters = new Map<string, string>();
  let era = "";
  const matches = sections.flatMap((section) => {
    if (!section.has_text) {
      chapters.set(section.id, section.title);
      era = ERA_STARTS.get(section.full_path) ?? era;
      return [];
    }
    if (activeEra && activeEra !== era) return [];
    const { narrative, banner, bannerCaption } = sectionReaderContent(section);
    if (!narrative.trim()) return [];
    const chapter = chapters.get(section.parent_id ?? "") ?? era;
    if (query && ![chapter, section.title, narrative].some(
      (value) => normalizePersian(value).replaceAll(" ", "").includes(query),
    )) return [];
    return [{ section, chapter, narrative, banner, bannerCaption }];
  });
  const totalPages = Math.ceil(matches.length / PAGE_SIZE);
  const page = Math.min(requestedPage, totalPages || 1);
  const start = (page - 1) * PAGE_SIZE;
  return { items: matches.slice(start, start + PAGE_SIZE), total: matches.length, page, totalPages };
}

function excerpt(narrative: string) {
  const text = narrative.trim().replace(/\s+/g, " ");
  return text.length > 220 ? text.slice(0, 220).replace(/\s+\S*$/, "") + "…" : text;
}

function buildStoriesHref(params: {
  search?: string;
  era?: string;
  page?: number;
}) {
  const sp = new URLSearchParams();
  if (params.search?.trim()) sp.set("search", params.search.trim());
  if (params.era) sp.set("era", params.era);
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

  const [params, textEdition] = await Promise.all([
    searchParams,
    publicEdition("shahnameh"),
  ]);

  const parsed = parseArchiveParams(params);
  const era = parsed.era[0] === "اساطیری" ? "پیشدادیان" : parsed.era[0];
  const activeEra = ERA_FILTERS.includes(era) ? era : "";
  const sections = textEdition ? await editionSections(textEdition) : [];
  const result = findNarratives(sections, parsed.search, activeEra, parsed.page);
  const hasFilters = Boolean(parsed.search || activeEra);

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="stories"
      hasAuthorizedOriginalText={Boolean(textEdition)}
      breadcrumbsTail={[{ label: "روایت‌ها" }]}
    >
      <div className="work-hub-page">
        <header className="search-editorial-header shahnameh-story-banner">
          <div className="shahnameh-story-banner-art"><Image src="/classics/artwork/shahnameh-periods/mythic.webp" alt="پیکرهٔ سنگی الهام‌گرفته از جهان اساطیری شاهنامه" fill sizes="(max-width:600px) 130px, 240px" preload /></div>
          <h1 className="search-editorial-title">روایت روان شاهنامه</h1>
          <p className="search-editorial-subtitle">
            شاهنامه را بخش‌به‌بخش، به زبان امروز و همراه با تصویر بخوانید.
          </p>
        </header>

        <div className="directory-controls">
          <Form
            action={SHAHNAMEH_ROUTES.stories}
            scroll={false}
            key={`${parsed.search}-${activeEra}`}
            className="directory-search-row"
            role="search"
            aria-label="جست‌وجو در روایت‌های شاهنامه"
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
                placeholder="جست‌وجو در عنوان و متن روایت‌ها"
                aria-label="جست‌وجو در عنوان و متن روایت‌ها"
              />
              {parsed.search ? (
                <Link
                  href={buildStoriesHref({ era: activeEra })}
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
                href={buildStoriesHref({ search: parsed.search })}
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

        {result.items.length > 0 ? (
          <>
            <p className="shahnameh-narrative-count" role="status">{toPersianDigits(result.total)} روایت</p>
            <div className="editorial-story-grid">
              {result.items.map(({ section, chapter, narrative, banner, bannerCaption }) => (
                <Link
                  key={section.id}
                  href={`${sectionHref("shahnameh", section.full_path)}?tab=narrative`}
                  prefetch={false}
                  className="editorial-story-card shahnameh-narrative-card"
                >
                  <div className="editorial-story-media">
                    <EditorialMediaImage
                      src={banner}
                      alt={bannerCaption ?? ""}
                      label={section.title}
                      variant="story"
                    />
                  </div>
                  <div className="editorial-story-body">
                    <span className="shahnameh-story-index">{chapter}</span>
                    <h2>{section.title}</h2>
                    <p className="shahnameh-story-description">{excerpt(narrative)}</p>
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
                  page: p,
                })
              }
              ariaLabel="صفحه‌بندی روایت‌های شاهنامه"
            />
          </>
        ) : (
          <EmptyState
            className="directory-empty"
            title="روایتی با این مشخصات پیدا نشد"
            description="عبارت جست‌وجو یا دورهٔ انتخاب‌شده را تغییر دهید."
            actionLabel="مشاهدهٔ همهٔ روایت‌ها"
            actionHref={SHAHNAMEH_ROUTES.stories}
          />
        )}
      </div>
    </LiteraryWorkShell>
  );
}
