"use client";

import { useMemo, useState } from "react";
import {
  getAllCategories,
  normalizePersianQuery,
  toPersianDigits,
  type ClassicalAuthor,
  type LiteraryCategorySlug,
} from "@/lib/classics/catalog";
import { AuthorCard } from "./AuthorCard";
import { EmptyState } from "./EmptyState";
import { LiterarySearch } from "./LiterarySearch";

interface AuthorsDirectoryProps {
  authors: ClassicalAuthor[];
}

export function AuthorsDirectory({ authors }: AuthorsDirectoryProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    LiteraryCategorySlug | "all"
  >("all");
  const categories = useMemo(() => getAllCategories(), []);

  const filtered = useMemo(() => {
    const q = normalizePersianQuery(query);
    return authors.filter((author) => {
      if (
        selectedCategory !== "all" &&
        !author.categorySlugs.includes(selectedCategory)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        normalizePersianQuery(author.name).includes(q) ||
        normalizePersianQuery(author.fullName).includes(q) ||
        normalizePersianQuery(author.role).includes(q) ||
        normalizePersianQuery(author.shortBio).includes(q) ||
        normalizePersianQuery(author.era).includes(q)
      );
    });
  }, [authors, query, selectedCategory]);

  return (
    <div className="space-y-6">
      <div className="border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-4 sm:p-5">
        <LiterarySearch
          initialQuery={query}
          onQueryChange={setQuery}
          compact
          placeholder="جست‌وجو در نام شاعر، نویسنده، دوره یا نقش ادبی..."
          ariaLabel="جست‌وجوی شاعران و نویسندگان"
        />

        <div
          role="group"
          aria-label="فیلتر پدیدآورندگان بر اساس تالار ادبی"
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
          {categories.map((cat) => {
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

        <p className="mt-3 text-xs text-[var(--kohan-ink-muted)]">
          نمایش {toPersianDigits(filtered.length)} پدیدآور از{" "}
          {toPersianDigits(authors.length)} شاعر و نویسنده
        </p>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((author) => (
            <AuthorCard key={author.id} author={author} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="شاعر یا نویسنده‌ای با این مشخصات یافت نشد"
          description="عبارت جست‌وجو یا تالار انتخاب‌شده را تغییر دهید."
        />
      )}
    </div>
  );
}
