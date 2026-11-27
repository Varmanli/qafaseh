"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { FiFilter, FiSearch } from "react-icons/fi";

import { ArchiveSearchPanel } from "@/components/classics/ferdowsi/archive-search-panel";
import { CharacterCard } from "@/components/classics/ferdowsi/character-card";
import { PageHeroHeader } from "@/components/classics/ferdowsi/page-hero-header";
import { SelectControl } from "@/components/classics/ferdowsi/select-control";
import {
  archiveOptions,
  type ArchiveSearchResult,
  type CharacterArchiveQuery,
  type CharacterSort,
  type SearchMatch,
  toFaNumber,
} from "@/lib/classics/ferdowsi/archive-search";
import type { Character } from "@/types/classics/ferdowsi/character";

type CharactersArchiveProps = {
  filterOptions: {
    dynasties: string[];
    nationalities: string[];
  };
  result: ArchiveSearchResult<Character>;
  totalCount: number;
};

const sortOptions: Array<{ label: string; value: CharacterSort }> = [
  { label: "مهم‌ترین‌ها", value: "featured" },
  { label: "جدیدترین", value: "newest" },
  { label: "الفبایی", value: "alphabetic" },
];

export function CharactersArchive({
  filterOptions,
  result,
}: CharactersArchiveProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const filters = result.filters as CharacterArchiveQuery;
  const [draftSearch, setDraftSearch] = useState(filters.search ?? "");
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<CharacterArchiveQuery>(filters);

  const navigate = useCallback(
    (next: CharacterArchiveQuery) => {
      const url = buildCharactersUrl(pathname, next);
      startTransition(() => router.replace(url, { scroll: false }));
    },
    [pathname, router],
  );

  useEffect(() => {
    const normalizedSearch = draftSearch.trim();
    const timer = window.setTimeout(() => {
      if (normalizedSearch !== (filters.search ?? "")) {
        navigate({
          ...filters,
          cursor: undefined,
          page: 1,
          search: normalizedSearch,
        });
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [draftSearch, filters, navigate]);

  const activeFilters = useMemo(
    () => getActiveCharacterFilters(filters),
    [filters],
  );
  function openOptions() {
    setDraftFilters({ ...filters });
    setIsOptionsOpen(true);
  }

  function toggleDraftList(
    key: "dynasty" | "era" | "nationality" | "role",
    value: string,
  ) {
    setDraftFilters((current) => {
      const selected = current[key] ?? [];
      return {
        ...current,
        [key]: selected.includes(value)
          ? selected.filter((item) => item !== value)
          : [...selected, value],
      };
    });
  }

  function applyOptions() {
    navigate({ ...draftFilters, cursor: undefined, page: 1 });
    setIsOptionsOpen(false);
  }

  function resetDraftOptions() {
    setDraftFilters({
      ...draftFilters,
      dynasty: [],
      era: [],
      nationality: [],
      role: [],
      sort: "featured",
      cursor: undefined,
      page: 1,
    });
  }

  function removeFilter(key: keyof CharacterArchiveQuery, value?: string) {
    if (key === "search") {
      setDraftSearch("");
      navigate({ ...filters, cursor: undefined, page: 1, search: "" });
      return;
    }

    const current = filters[key];
    if (Array.isArray(current)) {
      navigate({
        ...filters,
        [key]: current.filter((item) => item !== value),
        cursor: undefined,
        page: 1,
      });
      return;
    }

    navigate({ ...filters, [key]: undefined, cursor: undefined, page: 1 });
  }

  function resetFilters() {
    setDraftSearch("");
    startTransition(() => router.replace(pathname, { scroll: false }));
  }

  return (
    <section className="relative mx-auto w-full max-w-7xl px-4 py-32 sm:px-6 md:py-36">
      <PageHeroHeader
        className="mb-16 md:mb-20"
        eyebrow="The Great Persian Epic"
        highlight="شاهنامه"
        title="ناموران"
      />

      <div className="mb-10">
        <ArchiveSearchPanel
          activeFilters={activeFilters}
          activeFilterCount={activeFilters.filter((filter) => filter.key !== "search").length}
          filterControls={
            <>
              <FilterMenu
                label="دوره"
                options={archiveOptions.eras}
                selected={draftFilters.era ?? []}
                onToggle={(value) => toggleDraftList("era", value)}
              />
              <FilterMenu
                label="نقش"
                options={archiveOptions.characterRoles}
                selected={draftFilters.role ?? []}
                onToggle={(value) => toggleDraftList("role", value)}
              />
              <FilterMenu
                label="خاندان"
                options={filterOptions.dynasties}
                selected={draftFilters.dynasty ?? []}
                onToggle={(value) => toggleDraftList("dynasty", value)}
              />
              <FilterMenu
                label="ملیت"
                options={filterOptions.nationalities}
                selected={draftFilters.nationality ?? []}
                onToggle={(value) => toggleDraftList("nationality", value)}
              />
            </>
          }
          isOptionsOpen={isOptionsOpen}
          onClearSearch={() => removeFilter("search")}
          onOptionsApply={applyOptions}
          onOptionsClose={() => setIsOptionsOpen(false)}
          onOptionsOpen={openOptions}
          onOptionsReset={resetDraftOptions}
          onRemoveFilter={(filter) =>
            removeFilter(
              filter.key as keyof CharacterArchiveQuery,
              filter.value,
            )
          }
          onResetFilters={resetFilters}
          onSearchChange={setDraftSearch}
          placeholder="جستجو در نام، لقب، توضیحات و روایت شخصیت‌ها..."
          searchValue={draftSearch}
          sortControl={
            <SortMenu
              value={draftFilters.sort ?? "featured"}
              onChange={(sort) =>
                setDraftFilters((current) => ({ ...current, sort }))
              }
            />
          }
        />
      </div>

      {isPending ? <CharacterSkeletonGrid /> : null}

      {!isPending && result.items.length ? (
        <>
          <div className="relative z-0 grid grid-cols-1 gap-x-6 md:gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:gap-x-10">
            {result.items.map((character) => (
              <div key={character.id} className="animate-fade-up">
                <CharacterCard character={character} />
                <MatchExcerpt match={result.matches[character.id]} />
              </div>
            ))}
          </div>
          <ArchivePagination
            currentPage={result.page}
            filters={filters}
            pathname={pathname}
            totalPages={result.totalPages}
          />
        </>
      ) : null}

      {!isPending && !result.items.length ? (
        <EmptyState
          didYouMean={result.didYouMean}
          onSuggestion={() => {
            if (result.didYouMean) setDraftSearch(result.didYouMean);
          }}
        />
      ) : null}

    </section>
  );
}

function FilterMenu({
  label,
  labels,
  onToggle,
  options,
  selected,
}: {
  label: string;
  labels?: Record<string, string>;
  onToggle: (value: string) => void;
  options: string[];
  selected: string[];
}) {
  return (
    <SelectControl
      icon={<FiFilter className="shrink-0 text-shah-gold-500" />}
      multiple
      onChange={(value) => {
        const next = value as string[];
        const changed =
          options.find(
            (option) => selected.includes(option) !== next.includes(option),
          ) ?? "";
        if (changed) onToggle(changed);
      }}
      options={options.map((option) => ({
        label: labels?.[option] ?? option,
        value: option,
      }))}
      placeholder={label}
      value={selected}
    />
  );
}

function SortMenu({
  onChange,
  value,
}: {
  onChange: (value: CharacterSort) => void;
  value: CharacterSort;
}) {
  return (
    <SelectControl
      onChange={(next) => onChange(next as CharacterSort)}
      options={sortOptions}
      placeholder="مرتب‌سازی"
      value={value}
    />
  );
}

function MatchExcerpt({ match }: { match?: SearchMatch }) {
  if (!match?.excerpt) return null;
  return (
    <div className="mx-auto mt-3 max-w-72 rounded-2xl border border-shah-gold-500/15 bg-white/60 px-4 py-3 text-center text-xs font-semibold leading-6 text-zinc-600 backdrop-blur dark:bg-white/5 dark:text-zinc-300">
      <HighlightedText terms={match.terms} text={match.excerpt} />
    </div>
  );
}

function HighlightedText({ terms, text }: { terms: string[]; text: string }) {
  if (!terms.length) return <>{text}</>;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
  return (
    <>
      {text.split(pattern).map((part, index) =>
        terms.some((term) => part.includes(term)) ? (
          <mark
            key={`${part}-${index}`}
            className="rounded bg-shah-gold-300/40 px-1 text-inherit"
          >
            {part}
          </mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </>
  );
}

function EmptyState({
  didYouMean,
  onSuggestion,
}: {
  didYouMean?: string;
  onSuggestion: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-4xl border border-shah-gold-500/10 bg-white/45 py-24 text-center backdrop-blur-xl dark:bg-white/5">
      <FiSearch className="mb-6 h-14 w-14 text-shah-gold-500/50" />
      <h2 className="text-xl font-black text-zinc-900 dark:text-white">
        شخصیتی با این فیلترها پیدا نشد
      </h2>
      <p className="mt-3 max-w-md text-sm font-medium leading-7 text-zinc-500">
        بخشی از نام، لقب یا دوره را کوتاه‌تر وارد کنید یا چند فیلتر را حذف کنید.
      </p>
      {didYouMean ? (
        <button
          type="button"
          onClick={onSuggestion}
          className="mt-6 rounded-full bg-shah-gold-500 px-5 py-3 text-sm font-black text-white"
        >
          جستجوی «{didYouMean}»
        </button>
      ) : null}
    </div>
  );
}

function CharacterSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:gap-x-10">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="mx-auto h-96 w-72 animate-pulse rounded-[3rem] bg-shah-gold-500/10"
        />
      ))}
    </div>
  );
}

function ArchivePagination({
  currentPage,
  filters,
  pathname,
  totalPages,
}: {
  currentPage: number;
  filters: CharacterArchiveQuery;
  pathname: string;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from(
    { length: totalPages },
    (_, index) => index + 1,
  ).filter(
    (page) =>
      page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1,
  );

  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  const getHref = (page: number) =>
    buildCharactersUrl(pathname, {
      ...filters,
      cursor: undefined,
      page,
    });

  return (
    <nav
      className="mt-16 flex w-full justify-center px-4"
      aria-label="صفحه‌بندی"
    >
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/75 p-2 shadow-[0_18px_55px_rgba(0,0,0,0.10)] backdrop-blur-2xl dark:shadow-[0_18px_55px_rgba(0,0,0,0.35)]">
        <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-linear-to-l from-transparent via-shah-gold-300/45 to-transparent" />
        <div className="pointer-events-none absolute -right-10 top-1/2 h-20 w-32 -translate-y-1/2 rounded-full bg-shah-gold-400/10 blur-3xl" />

        <div className="relative z-10 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <Link
            href={hasPrev ? getHref(currentPage - 1) : "#"}
            aria-disabled={!hasPrev}
            tabIndex={hasPrev ? 0 : -1}
            className={`group flex h-10 items-center justify-center rounded-2xl border px-3 text-xs font-black transition-all sm:h-11 sm:px-4 sm:text-sm ${
              hasPrev
                ? "border-border/80 bg-background/70 text-foreground/75 hover:border-shah-gold-400/50 hover:bg-shah-gold-400 hover:text-[#071426] hover:shadow-[0_10px_28px_rgba(246,184,31,0.20)]"
                : "pointer-events-none border-border/40 bg-muted/40 text-muted-foreground/45"
            }`}
          >
            قبلی
          </Link>

          <div className="mx-1 hidden h-6 w-px bg-border/70 sm:block" />

          {pages.map((page, index) => {
            const previous = pages[index - 1];
            const isActive = page === currentPage;

            return (
              <div key={page} className="flex items-center gap-1.5 sm:gap-2">
                {previous && page - previous > 1 ? (
                  <span className="flex h-10 min-w-8 items-center justify-center rounded-xl text-sm font-black text-muted-foreground sm:h-11">
                    ...
                  </span>
                ) : null}

                <Link
                  href={getHref(page)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex h-10 min-w-10 items-center justify-center rounded-2xl border px-3 text-sm font-black transition-all duration-300 sm:h-11 sm:min-w-11 sm:px-4 ${
                    isActive
                      ? "border-shah-gold-400 bg-shah-gold-400 text-[#071426] shadow-[0_12px_30px_rgba(246,184,31,0.30)]"
                      : "border-border/70 bg-background/65 text-foreground/70 hover:-translate-y-0.5 hover:border-shah-gold-400/45 hover:bg-shah-gold-400/12 hover:text-foreground hover:shadow-[0_10px_25px_rgba(0,0,0,0.08)]"
                  }`}
                >
                  {isActive ? (
                    <span className="absolute inset-x-2 -bottom-px h-px rounded-full bg-white/60" />
                  ) : null}
                  <span className="relative z-10">{toFaNumber(page)}</span>
                </Link>
              </div>
            );
          })}

          <div className="mx-1 hidden h-6 w-px bg-border/70 sm:block" />

          <Link
            href={hasNext ? getHref(currentPage + 1) : "#"}
            aria-disabled={!hasNext}
            tabIndex={hasNext ? 0 : -1}
            className={`group flex h-10 items-center justify-center rounded-2xl border px-3 text-xs font-black transition-all sm:h-11 sm:px-4 sm:text-sm ${
              hasNext
                ? "border-border/80 bg-background/70 text-foreground/75 hover:border-shah-gold-400/50 hover:bg-shah-gold-400 hover:text-[#071426] hover:shadow-[0_10px_28px_rgba(246,184,31,0.20)]"
                : "pointer-events-none border-border/40 bg-muted/40 text-muted-foreground/45"
            }`}
          >
            بعدی
          </Link>
        </div>
      </div>
    </nav>
  );
}

function getActiveCharacterFilters(filters: CharacterArchiveQuery) {
  const chips: Array<{
    key: keyof CharacterArchiveQuery;
    label: string;
    value?: string;
  }> = [];
  if (filters.search)
    chips.push({ key: "search", label: `جستجو: ${filters.search}` });
  filters.era?.forEach((value) =>
    chips.push({ key: "era", label: value, value }),
  );
  filters.role?.forEach((value) =>
    chips.push({ key: "role", label: value, value }),
  );
  filters.dynasty?.forEach((value) =>
    chips.push({ key: "dynasty", label: `خاندان: ${value}`, value }),
  );
  filters.nationality?.forEach((value) =>
    chips.push({ key: "nationality", label: `ملیت: ${value}`, value }),
  );
  return chips;
}

function buildCharactersUrl(pathname: string, filters: CharacterArchiveQuery) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.era?.length) params.set("era", filters.era.join(","));
  if (filters.role?.length) params.set("role", filters.role.join(","));
  if (filters.dynasty?.length) params.set("dynasty", filters.dynasty.join(","));
  if (filters.nationality?.length)
    params.set("nationality", filters.nationality.join(","));
  if (filters.sort && filters.sort !== "featured")
    params.set("sort", filters.sort);
  if (filters.cursor) params.set("cursor", filters.cursor);
  if (filters.page && filters.page > 1)
    params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
