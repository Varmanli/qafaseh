import { IllustratedBanner } from "@/components/classics/IllustratedBanner";
import type { Metadata } from "next";
import Link from "next/link";
import Form from "next/form";
import { notFound } from "next/navigation";
import { ArrowLeft, RotateCcw, Search, X } from "lucide-react";
import { EditorialMediaImage } from "@/components/classics/EditorialMediaImage";
import { EmptyState } from "@/components/classics/EmptyState";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import { getWorkBySlug, toPersianDigits } from "@/lib/classics/catalog";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { readStories } from "@/lib/classics/ferdowsi/story-store";
import { pageNumber } from "@/lib/classics/text/normalize";
import { readingEdition } from "@/lib/classics/text/preview";
import { searchOriginal, sectionHref } from "@/lib/classics/text/store";
import type { Character } from "@/types/classics/ferdowsi/character";
import type { Story } from "@/types/classics/ferdowsi/story";

export const metadata: Metadata = {
  title: "جست‌وجو در شاهنامه | شاهنامه‌سرا",
  description:
    "جست‌وجوی تخصصی در داستان‌ها، شخصیت‌ها و محتوای در دسترس شاهنامهٔ فردوسی.",
  alternates: { canonical: "/classics/works/shahnameh/search" },
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

type WorkSearchType = "all" | "stories" | "characters" | "original-text";

const MAX_QUERY_LENGTH = 200;

function plainText(value = "") {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalize(value = "") {
  return plainText(value)
    .toLowerCase()
    .replace(/[ي]/g, "ی")
    .replace(/[ك]/g, "ک")
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesQuery(parts: string[], query: string) {
  return normalize(parts.filter(Boolean).join(" ")).includes(query);
}

function matchCharacters(characters: Character[], query: string) {
  if (!query) return [];
  return characters.filter((character) =>
    includesQuery(
      [
        character.name,
        character.slug,
        character.title,
        character.role,
        character.nationality,
        character.nameMeaning,
        character.dynasty,
        character.shortDescription,
        character.fullDescription,
        character.quote,
        ...character.epithets,
        ...character.enemies,
        ...character.achievements,
      ],
      query,
    ),
  );
}

function matchStories(stories: Story[], query: string) {
  if (!query) return [];
  return stories.filter((story) =>
    includesQuery(
      [
        story.title,
        story.slug,
        story.subtitle,
        story.shortDescription,
        story.content,
        story.quote,
        ...story.characters.map((c) => c.name),
        ...story.characters.map((c) => c.slug),
        ...story.sections.map((s) => s.title),
        ...story.sections.map((s) => s.content),
      ],
      query,
    ),
  );
}

function buildSearchHref(params: {
  q?: string;
  type?: WorkSearchType;
  preview?: string;
  page?: number;
}): string {
  const sp = new URLSearchParams();
  if (params.q?.trim()) sp.set("q", params.q.trim());
  if (params.type && params.type !== "all") sp.set("type", params.type);
  if (params.preview) sp.set("preview", params.preview);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  return sp.size ? `${SHAHNAMEH_ROUTES.search}?${sp}` : SHAHNAMEH_ROUTES.search;
}

export default async function ShahnamehSearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    type?: string | string[];
    preview?: string | string[];
    page?: string | string[];
  }>;
}) {
  const work = getWorkBySlug("shahnameh");
  if (!work) notFound();

  const raw = await searchParams;
  const rawQ = (Array.isArray(raw.q) ? raw.q[0] : raw.q) ?? "";
  const rawType = (Array.isArray(raw.type) ? raw.type[0] : raw.type) ?? "all";
  const preview = typeof raw.preview === "string" ? raw.preview : undefined;
  const page = pageNumber(Array.isArray(raw.page) ? raw.page[0] : raw.page);

  const trimmedQ = rawQ.trim();
  const invalidQuery = trimmedQ.length > MAX_QUERY_LENGTH;
  const displayQuery = trimmedQ.slice(0, MAX_QUERY_LENGTH);
  const query = invalidQuery ? "" : normalize(displayQuery);

  const [characters, stories, edition] = await Promise.all([
    readCharacters().catch(() => []),
    readStories().catch(() => []),
    readingEdition("shahnameh", preview),
  ]);

  const hasAuthorizedText = Boolean(edition);
  const allowedTypes: WorkSearchType[] = hasAuthorizedText
    ? ["all", "stories", "characters", "original-text"]
    : ["all", "stories", "characters"];
  const type: WorkSearchType = allowedTypes.includes(rawType as WorkSearchType)
    ? (rawType as WorkSearchType)
    : "all";

  const matchedStories = query ? matchStories(stories, query) : [];
  const matchedCharacters = query ? matchCharacters(characters, query) : [];
  const matchedOriginal =
    query && edition ? await searchOriginal(edition, displayQuery, page) : [];

  const counts = {
    all:
      matchedStories.length +
      matchedCharacters.length +
      (hasAuthorizedText ? Math.min(matchedOriginal.length, 20) : 0),
    stories: matchedStories.length,
    characters: matchedCharacters.length,
    "original-text": hasAuthorizedText
      ? Math.min(matchedOriginal.length, 20)
      : 0,
  };

  const visibleStories =
    type === "all" || type === "stories" ? matchedStories : [];
  const visibleCharacters =
    type === "all" || type === "characters" ? matchedCharacters : [];
  const visibleOriginal =
    hasAuthorizedText && (type === "all" || type === "original-text")
      ? matchedOriginal.slice(0, 20)
      : [];

  const activeCount = counts[type];

  const tabs: Array<{ key: WorkSearchType; label: string }> = [
    { key: "all", label: "همه نتایج" },
    { key: "stories", label: "داستان‌ها" },
    { key: "characters", label: "شخصیت‌ها" },
    ...(hasAuthorizedText
      ? [{ key: "original-text" as const, label: "متن اصلی" }]
      : []),
  ];

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="search"
      hasAuthorizedOriginalText={hasAuthorizedText}
      preview={preview}
      breadcrumbsTail={[{ label: "جست‌وجو" }]}
    >
      <div className="classical-search-page">
        <IllustratedBanner art="/classics/artwork/sections/shahname-189.webp" title="جست‌وجو در شاهنامه">
            {hasAuthorizedText
              ? "در میان داستان‌ها، شخصیت‌ها و متن اصلی شاهنامه جست‌وجو کنید."
              : "در میان داستان‌ها، شخصیت‌ها، القاب و دودمان‌های شاهنامه جست‌وجو کنید."}
        </IllustratedBanner>

        <section
          className="search-main-panel"
          aria-label="جست‌وجوی اختصاصی شاهنامه"
        >
          <Form
            action={SHAHNAMEH_ROUTES.search}
            scroll={false}
            key={`${displayQuery}-${type}`}
            className="search-main-form"
            role="search"
            aria-label="جست‌وجو در شاهنامه"
          >
            {type !== "all" ? (
              <input type="hidden" name="type" value={type} />
            ) : null}
            {preview ? (
              <input type="hidden" name="preview" value={preview} />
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
                defaultValue={displayQuery}
                maxLength={MAX_QUERY_LENGTH}
                placeholder="نام شخصیت، عنوان داستان، لقب یا دودمان را وارد کنید..."
                aria-label="عبارت جست‌وجو در شاهنامه"
              />
              {displayQuery ? (
                <Link
                  href={buildSearchHref({ preview })}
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

          {query ? (
            <>
              <div className="directory-chips-row">
                <nav
                  className="directory-chips"
                  aria-label="فیلتر نتایج شاهنامه"
                >
                  {tabs.map((tab) => {
                    const active = type === tab.key;
                    return (
                      <Link
                        key={tab.key}
                        href={buildSearchHref({
                          q: displayQuery,
                          type: tab.key,
                          preview,
                        })}
                        scroll={false}
                        aria-current={active ? "true" : undefined}
                        className={`directory-chip${active ? " is-active" : ""}`}
                      >
                        <span>{tab.label}</span>
                        <span className="search-filter-chip-count">
                          ({toPersianDigits(counts[tab.key])})
                        </span>
                      </Link>
                    );
                  })}
                </nav>

                <Link
                  href={buildSearchHref({ preview })}
                  scroll={false}
                  className="directory-reset"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>بازنشانی</span>
                </Link>
              </div>

              <div className="search-meta-row">
                <p className="search-query-summary">
                  {activeCount > 0 ? (
                    <>
                      <strong>{toPersianDigits(activeCount)}</strong> نتیجه برای
                      «<strong>{displayQuery}</strong>»
                    </>
                  ) : (
                    <>
                      نتیجه‌ای برای «<strong>{displayQuery}</strong>» یافت نشد
                    </>
                  )}
                </p>
                <Link
                  href={`/classics/search?q=${encodeURIComponent(displayQuery)}`}
                  className="search-ferdowsi-link"
                >
                  <span>جست‌وجوی سراسری در قفسه کهن</span>
                  <ArrowLeft size={14} aria-hidden="true" />
                </Link>
              </div>
            </>
          ) : (
            <div className="search-meta-row">
              <p className="search-discovery-note">
                می‌توانید بر اساس نام شخصیت، عنوان داستان، لقب یا دودمان
                جست‌وجو کنید.
              </p>
              <Link href="/classics/search" className="search-ferdowsi-link">
                <span>جست‌وجو در کل قفسه کهن</span>
                <ArrowLeft size={14} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {invalidQuery ? (
          <section className="search-notice-box" aria-live="polite">
            <h2>عبارت جست‌وجو بیش از حد مجاز است</h2>
            <p>
              لطفاً عبارت کوتاه‌تری (حداکثر{" "}
              {toPersianDigits(MAX_QUERY_LENGTH)} نویسه) وارد کنید.
            </p>
            <Link
              href={buildSearchHref({ preview })}
              className="home-button home-primary"
            >
              <span>شروع جست‌وجوی تازه</span>
              <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          </section>
        ) : !query ? (
          <div className="search-sections-stack">
            {stories.length > 0 ? (
              <section aria-label="داستان‌های برگزیده شاهنامه">
                <div className="search-section-heading">
                  <h2>داستان‌های برگزیده</h2>
                  <Link href={SHAHNAMEH_ROUTES.stories}>
                    <span>همه داستان‌ها</span>
                    <ArrowLeft size={15} aria-hidden="true" />
                  </Link>
                </div>
                <div className="editorial-story-grid">
                  {stories.slice(0, 3).map((story) => (
                    <Link
                      key={story.id}
                      href={SHAHNAMEH_ROUTES.story(story.slug)}
                      className="editorial-story-card"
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
                        <h3>{story.title}</h3>
                        {story.subtitle ? (
                          <p className="editorial-story-subtitle">
                            {story.subtitle}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {characters.length > 0 ? (
              <section aria-label="شخصیت‌های برجسته شاهنامه">
                <div className="search-section-heading">
                  <h2>ناموران شاهنامه</h2>
                  <Link href={SHAHNAMEH_ROUTES.characters}>
                    <span>همه شخصیت‌ها</span>
                    <ArrowLeft size={15} aria-hidden="true" />
                  </Link>
                </div>
                <div className="editorial-character-grid">
                  {characters.slice(0, 4).map((character) => (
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
                        <h3>{character.name}</h3>
                        {character.title || character.role ? (
                          <p className="editorial-character-role">
                            {character.title || character.role}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : activeCount === 0 ? (
          <EmptyState
            className="directory-empty"
            title="نتیجه‌ای پیدا نشد"
            description="عبارت دیگری را امتحان کنید یا فیلترهای جست‌وجو را تغییر دهید."
            actionLabel="پاک کردن جست‌وجو"
            actionHref={buildSearchHref({ preview })}
          />
        ) : (
          <div className="search-sections-stack">
            {visibleStories.length > 0 ? (
              <section aria-label="نتایج داستان‌ها">
                <div className="search-section-heading">
                  <h2>داستان‌ها ({toPersianDigits(visibleStories.length)})</h2>
                </div>
                <div className="editorial-story-grid">
                  {visibleStories.map((story) => (
                    <Link
                      key={story.id}
                      href={SHAHNAMEH_ROUTES.story(story.slug)}
                      className="editorial-story-card"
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
                        <h3>{story.title}</h3>
                        {story.subtitle ? (
                          <p className="editorial-story-subtitle">
                            {story.subtitle}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {visibleCharacters.length > 0 ? (
              <section aria-label="نتایج شخصیت‌ها">
                <div className="search-section-heading">
                  <h2>
                    شخصیت‌ها ({toPersianDigits(visibleCharacters.length)})
                  </h2>
                </div>
                <div className="editorial-character-grid">
                  {visibleCharacters.map((character) => (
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
                        <h3>{character.name}</h3>
                        {character.title || character.role ? (
                          <p className="editorial-character-role">
                            {character.title || character.role}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {visibleOriginal.length > 0 ? (
              <section aria-label="نتایج متن اصلی">
                <div className="search-section-heading">
                  <h2>متن اصلی شاهنامه</h2>
                </div>
                <ul className="editorial-structured-list">
                  {visibleOriginal.map((block) => (
                    <li key={block.id} className="editorial-structured-row">
                      <div>
                        <Link
                          href={`${sectionHref("shahnameh", block.full_path, preview)}${preview ? "&" : "?"}page=${block.result_page}#verse-${block.id}`}
                          className="text-sm font-bold text-[var(--kohan-gold)] hover:underline"
                        >
                          {block.title}
                        </Link>
                        <p className={`mt-2 text-base leading-9 text-[var(--kohan-ink)]${block.block_kind !== "paragraph" ? " classics-poetry" : ""}`}>
                          {[
                            block.hemistich_first,
                            block.hemistich_second,
                            block.body,
                          ]
                            .filter(Boolean)
                            .join("   ")}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        )}
      </div>
    </LiteraryWorkShell>
  );
}
