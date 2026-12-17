"use client";

import { useMemo, useState } from "react";
import {
  getAllCategories,
  getCategoriesForWork,
  getWorkAuthorName,
  normalizePersianQuery,
  PUBLICATION_STATUS_META,
  TEXT_FORM_LABELS,
  toPersianDigits,
  type ClassicalWork,
  type LiteraryCategorySlug,
  type PublicationStatus,
  type TextForm,
} from "@/lib/classics/catalog";
import { EmptyState } from "./EmptyState";
import { LiterarySearch } from "./LiterarySearch";
import { WorkCard } from "./WorkCard";

interface CategoryCatalogBrowserProps {
  works: ClassicalWork[];
  categoryContext?: LiteraryCategorySlug;
  /** Enable category filter pills (used on /classics/works) */
  allowCategoryFilter?: boolean;
  initialCategory?: LiteraryCategorySlug | "all";
  searchPlaceholder?: string;
}

export function CategoryCatalogBrowser({
  works,
  categoryContext,
  allowCategoryFilter = false,
  initialCategory = "all",
  searchPlaceholder = "جست‌وجو در نام اثر، شاعر یا نویسنده...",
}: CategoryCatalogBrowserProps) {
  const [query, setQuery] = useState("");
  const [textForm, setTextForm] = useState<TextForm | "all">("all");
  const [status, setStatus] = useState<PublicationStatus | "all">("all");
  const [selectedCategory, setSelectedCategory] = useState<
    LiteraryCategorySlug | "all"
  >(initialCategory);

  const allCategories = useMemo(() => getAllCategories(), []);

  const filteredWorks = useMemo(() => {
    const normalized = normalizePersianQuery(query);
    return works.filter((work) => {
      if (textForm !== "all" && work.textForm !== textForm) return false;
      if (status !== "all" && work.status !== status) return false;
      if (allowCategoryFilter && selectedCategory !== "all") {
        const workCats = getCategoriesForWork(work.id);
        if (!workCats.some((c) => c.slug === selectedCategory)) return false;
      }
      if (!normalized) return true;
      const authorName = getWorkAuthorName(work);
      return (
        normalizePersianQuery(work.title).includes(normalized) ||
        normalizePersianQuery(work.subtitle ?? "").includes(normalized) ||
        normalizePersianQuery(work.shortDescription).includes(normalized) ||
        normalizePersianQuery(authorName).includes(normalized)
      );
    });
  }, [works, query, textForm, status, allowCategoryFilter, selectedCategory]);

  const hasFilters =
    Boolean(query.trim()) ||
    textForm !== "all" ||
    status !== "all" ||
    (allowCategoryFilter && selectedCategory !== "all");

  function resetFilters() {
    setQuery("");
    setTextForm("all");
    setStatus("all");
    setSelectedCategory("all");
  }

  return (
    <div className="space-y-6">
      {/* Filter toolbar */}
      <div className="border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_auto]">
          <LiterarySearch
            initialQuery={query}
            onQueryChange={setQuery}
            placeholder={searchPlaceholder}
            compact
            ariaLabel={searchPlaceholder}
          />

          <select
            aria-label="فیلتر قالب متن"
            value={textForm}
            onChange={(e) => setTextForm(e.target.value as TextForm | "all")}
            className="h-9 border border-[var(--kohan-border-strong)] bg-[var(--kohan-bg-elevated)] px-3 text-xs font-semibold text-[var(--kohan-ink)] sm:text-sm"
          >
            <option value="all">همهٔ قالب‌ها (نظم و نثر)</option>
            {(Object.keys(TEXT_FORM_LABELS) as TextForm[]).map((form) => (
              <option key={form} value={form}>
                {TEXT_FORM_LABELS[form]}
              </option>
            ))}
          </select>

          <select
            aria-label="فیلتر وضعیت انتشار"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as PublicationStatus | "all")
            }
            className="h-9 border border-[var(--kohan-border-strong)] bg-[var(--kohan-bg-elevated)] px-3 text-xs font-semibold text-[var(--kohan-ink)] sm:text-sm"
          >
            <option value="all">همهٔ وضعیت‌ها</option>
            {(Object.keys(PUBLICATION_STATUS_META) as PublicationStatus[]).map(
              (s) => (
                <option key={s} value={s}>
                  {PUBLICATION_STATUS_META[s].shortLabel}
                </option>
              ),
            )}
          </select>
        </div>

        {allowCategoryFilter ? (
          <div
            role="group"
            aria-label="فیلتر بر اساس تالار ادبی"
            className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--kohan-border)] pt-3.5"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`border px-2.5 py-1 text-xs font-semibold transition-colors ${
                selectedCategory === "all"
                  ? "border-[var(--kohan-gold)] bg-[var(--kohan-gold-soft)] text-[var(--kohan-ink)]"
                  : "border-[var(--kohan-border)] bg-[var(--kohan-bg-elevated)] text-[var(--kohan-ink-secondary)] hover:text-[var(--kohan-ink)]"
              }`}
            >
              همهٔ تالارها
            </button>
            {allCategories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  data-category={cat.slug}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--kohan-cat-accent)] bg-[var(--kohan-cat-soft)] text-[var(--kohan-cat-accent)]"
                      : "border-[var(--kohan-border)] bg-[var(--kohan-bg-elevated)] text-[var(--kohan-ink-secondary)] hover:text-[var(--kohan-ink)]"
                  }`}
                >
                  {cat.title}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--kohan-ink-muted)]">
          <span>
            نمایش {toPersianDigits(filteredWorks.length)} اثر از{" "}
            {toPersianDigits(works.length)} اثر فهرست‌شده
          </span>
          {hasFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[var(--kohan-gold)] hover:underline"
            >
              پاک کردن فیلترها
            </button>
          ) : null}
        </div>
      </div>

      {/* Results */}
      {filteredWorks.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredWorks.map((work) => (
            <WorkCard
              key={work.id}
              work={work}
              categoryContext={categoryContext}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="اثری با این فیلترها پیدا نشد"
          description="عبارت جست‌وجو یا فیلترهای انتخاب‌شده را تغییر دهید تا آثار فهرست‌شده دوباره نمایش داده شوند."
        />
      )}
    </div>
  );
}
