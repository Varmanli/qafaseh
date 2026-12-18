import { IllustratedBanner } from "@/components/classics/IllustratedBanner";
import type { Metadata } from "next";
import Link from "next/link";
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
  searchCharactersArchive,
  type CharacterSort,
} from "@/lib/classics/ferdowsi/archive-search";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { publicEdition } from "@/lib/classics/text/store";

export const metadata: Metadata = {
  title: "شخصیت‌های شاهنامه | شاهنامه‌سرا",
  description:
    "گالری ناموران و شخصیت‌های شاهنامهٔ فردوسی؛ پهلوانان، شهریاران و چهره‌های اسطوره‌ای با نقش و دودمان.",
  alternates: { canonical: "/classics/works/shahnameh/characters" },
};

export const dynamic = "force-dynamic";

function uniqueSorted(values: string[]) {
  return Array.from(
    new Set(values.map((value) => value.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, "fa"));
}

function buildCharactersHref(params: {
  search?: string;
  dynasty?: string;
  era?: string;
  sort?: string;
  page?: number;
}) {
  const sp = new URLSearchParams();
  if (params.search?.trim()) sp.set("search", params.search.trim());
  if (params.dynasty) sp.set("dynasty", params.dynasty);
  if (params.era) sp.set("era", params.era);
  if (params.sort && params.sort !== "featured") sp.set("sort", params.sort);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  return sp.size
    ? `${SHAHNAMEH_ROUTES.characters}?${sp}`
    : SHAHNAMEH_ROUTES.characters;
}

export default async function ShahnamehCharactersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const work = getWorkBySlug("shahnameh");
  if (!work) notFound();

  const [characters, params, textEdition] = await Promise.all([
    readCharacters().catch(() => []),
    searchParams,
    publicEdition("shahnameh"),
  ]);

  const parsed = parseArchiveParams(params);
  const activeDynasty = parsed.dynasty[0] ?? "";
  const activeEra = parsed.era[0] ?? "";
  const sort: CharacterSort = ["featured", "newest", "alphabetic"].includes(
    parsed.sort,
  )
    ? (parsed.sort as CharacterSort)
    : "featured";

  const result = searchCharactersArchive(characters, {
    cursor: parsed.cursor,
    dynasty: parsed.dynasty,
    era: parsed.era,
    nationality: parsed.nationality,
    page: parsed.page,
    role: parsed.role,
    search: parsed.search,
    sort,
  });

  const dynasties = uniqueSorted(characters.map((c) => c.dynasty)).slice(0, 8);
  const hasFilters = Boolean(parsed.search || activeDynasty || activeEra);

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="characters"
      hasAuthorizedOriginalText={Boolean(textEdition)}
      breadcrumbsTail={[{ label: "شخصیت‌ها" }]}
    >
      <div className="work-hub-page">
        <IllustratedBanner art="/classics/artwork/sections/shahname-137.webp" title="شخصیت‌های شاهنامه">
            پروندهٔ پهلوانان، شهریاران و ناموران شاهنامه (
            {toPersianDigits(characters.length)} شخصیت)
        </IllustratedBanner>

        {/* Approved directory search & dynasty filter bar */}
        <div className="directory-controls">
          <Form
            action={SHAHNAMEH_ROUTES.characters}
            scroll={false}
            key={`${parsed.search}-${activeDynasty}-${activeEra}-${sort}`}
            className="directory-search-row"
            role="search"
            aria-label="جست‌وجو در شخصیت‌های شاهنامه"
          >
            {activeDynasty ? (
              <input type="hidden" name="dynasty" value={activeDynasty} />
            ) : null}
            {activeEra ? (
              <input type="hidden" name="era" value={activeEra} />
            ) : null}
            {sort !== "featured" ? (
              <input type="hidden" name="sort" value={sort} />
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
                placeholder="جست‌وجوی نام، لقب یا دودمان شخصیت..."
                aria-label="جست‌وجوی شخصیت در شاهنامه"
              />
              {parsed.search ? (
                <Link
                  href={buildCharactersHref({
                    dynasty: activeDynasty,
                    era: activeEra,
                    sort,
                  })}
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

            <div
              className="directory-sort-pills"
              role="group"
              aria-label="مرتب‌سازی شخصیت‌ها"
            >
              {[
                { value: "featured", label: "برگزیده" },
                { value: "alphabetic", label: "الفبایی" },
              ].map((option) => {
                const active = sort === option.value;
                return (
                  <Link
                    key={option.value}
                    href={buildCharactersHref({
                      search: parsed.search,
                      dynasty: activeDynasty,
                      era: activeEra,
                      sort: option.value,
                    })}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    className={`directory-sort-pill${active ? " is-active" : ""}`}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </Form>

          {dynasties.length > 0 ? (
            <div className="directory-chips-row">
              <nav
                className="directory-chips"
                aria-label="فیلتر بر اساس دودمان"
              >
                <Link
                  href={buildCharactersHref({ search: parsed.search, sort })}
                  scroll={false}
                  aria-current={!activeDynasty && !activeEra ? "true" : undefined}
                  className={`directory-chip${!activeDynasty && !activeEra ? " is-active" : ""}`}
                >
                  همهٔ دودمان‌ها
                </Link>
                {dynasties.map((dynasty) => {
                  const active = activeDynasty === dynasty;
                  return (
                    <Link
                      key={dynasty}
                      href={buildCharactersHref({
                        search: parsed.search,
                        dynasty,
                        sort,
                      })}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      className={`directory-chip${active ? " is-active" : ""}`}
                    >
                      {dynasty}
                    </Link>
                  );
                })}
              </nav>

              {hasFilters ? (
                <Link
                  href={SHAHNAMEH_ROUTES.characters}
                  scroll={false}
                  className="directory-reset"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>بازنشانی</span>
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Clean portrait gallery grid */}
        {result.items.length > 0 ? (
          <>
            <div className="editorial-character-grid">
              {result.items.map((character) => (
                <Link
                  key={character.id}
                  href={SHAHNAMEH_ROUTES.character(character.slug)}
                  className="editorial-character-card"
                >
                  <div className="editorial-character-media">
                    <EditorialMediaImage
                      src={character.portraitImage || character.sceneImage}
                      alt={character.name}
                      label={character.name}
                      variant="character"
                    />
                  </div>
                  <div className="editorial-character-body">
                    <h2>{character.name}</h2>
                    {character.title || character.role || character.dynasty ? (
                      <p className="editorial-character-role">
                        {character.title || character.role || character.dynasty}
                      </p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>

            <EditorialPagination
              page={result.page}
              pageCount={result.totalPages}
              buildHref={(p) =>
                buildCharactersHref({
                  search: parsed.search,
                  dynasty: activeDynasty,
                  era: activeEra,
                  sort,
                  page: p,
                })
              }
              ariaLabel="صفحه‌بندی شخصیت‌های شاهنامه"
            />
          </>
        ) : (
          <EmptyState
            className="directory-empty"
            title="شخصیتی با این مشخصات پیدا نشد"
            description="عبارت جست‌وجو یا فیلتر دودمان را تغییر دهید."
            actionLabel="مشاهده همه شخصیت‌ها"
            actionHref={SHAHNAMEH_ROUTES.characters}
          />
        )}
      </div>
    </LiteraryWorkShell>
  );
}
