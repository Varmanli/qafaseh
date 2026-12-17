import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  getAuthorById,
  getCategoriesForWork,
  getPrimaryCategoryForWork,
  getWorkAuthorName,
  getWorkDetailHref,
  TEXT_FORM_LABELS,
  type ClassicalWork,
  type LiteraryCategorySlug,
} from "@/lib/classics/catalog";
import { AvailabilityStatus } from "./AvailabilityStatus";
import { ClassicalBookCover } from "./ClassicalBookCover";

interface WorkCardProps {
  work: ClassicalWork;
  categoryContext?: LiteraryCategorySlug;
  variant?: "default" | "editorial-row" | "heritage-card";
  className?: string;
}

export function WorkCard({
  work,
  categoryContext,
  variant = "default",
  className = "",
}: WorkCardProps) {
  const author = getAuthorById(work.authorId);
  const authorName = getWorkAuthorName(work);
  const categories = getCategoriesForWork(work.id);
  const primaryCategory = getPrimaryCategoryForWork(work.id);
  const accentSlug =
    categoryContext ?? primaryCategory?.slug ?? "epic-mythology";
  const detailHref = getWorkDetailHref(work);

  if (variant === "heritage-card") {
    return (
      <article
        data-category={accentSlug}
        className={`group flex items-stretch gap-4 border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-3.5 transition-colors hover:border-[var(--kohan-cat-border)] ${className}`}
      >
        <Link href={detailHref} className="w-20 shrink-0 sm:w-24">
          <ClassicalBookCover
            work={work}
            categoryContext={accentSlug}
            sizes="96px"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--kohan-cat-accent)]">
                {primaryCategory?.title}
              </span>
              <AvailabilityStatus status={work.status} compact />
            </div>

            <h3 className="mt-1.5 text-base font-extrabold text-[var(--kohan-ink)]">
              <Link
                href={detailHref}
                className="transition-colors hover:text-[var(--kohan-cat-accent)]"
              >
                {work.title}
              </Link>
            </h3>

            <p className="mt-0.5 truncate text-xs text-[var(--kohan-ink-muted)]">
              {authorName} · {work.era}
            </p>

            <p className="mt-2 line-clamp-2 text-xs leading-6 text-[var(--kohan-ink-secondary)]">
              {work.shortDescription}
            </p>
          </div>

          <div className="mt-3">
            <Link
              href={detailHref}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--kohan-cat-accent)] hover:underline"
            >
              <span>معرفی اثر</span>
              <ArrowLeft
                aria-hidden="true"
                className="size-3.5 transition-transform group-hover:-translate-x-0.5"
              />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "editorial-row") {
    return (
      <article
        data-category={accentSlug}
        className={`flex flex-col justify-between gap-4 border-b border-[var(--kohan-border)] py-5 sm:flex-row sm:items-start ${className}`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-extrabold text-[var(--kohan-ink)] sm:text-lg">
              <Link
                href={detailHref}
                className="transition-colors hover:text-[var(--kohan-cat-accent)]"
              >
                {work.title}
              </Link>
            </h3>
            <span className="text-xs text-[var(--kohan-ink-muted)]">
              — {authorName}
            </span>
          </div>

          <p className="mt-2 max-w-2xl text-xs leading-7 text-[var(--kohan-ink-secondary)] sm:text-sm">
            {work.shortDescription}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/classics/categories/${cat.slug}`}
                className="border border-[var(--kohan-border)] bg-[var(--kohan-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--kohan-ink-secondary)] transition-colors hover:border-[var(--kohan-gold)] hover:text-[var(--kohan-ink)]"
              >
                {cat.title}
              </Link>
            ))}
            <span className="text-[11px] text-[var(--kohan-ink-muted)]">
              {TEXT_FORM_LABELS[work.textForm]} · {work.era}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
          <AvailabilityStatus status={work.status} compact />
          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--kohan-cat-accent)] transition-opacity hover:opacity-80"
          >
            <span>{work.ctaLabel ?? "مشاهدهٔ صفحهٔ اثر"}</span>
            <ArrowLeft aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article
      data-category={accentSlug}
      className={`group flex h-full flex-col border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-3.5 transition-colors hover:border-[var(--kohan-cat-border)] ${className}`}
    >
      {/* Consistent 3:4 book cover */}
      <div className="relative">
        <Link href={detailHref} className="block">
          <ClassicalBookCover work={work} categoryContext={accentSlug} />
        </Link>
        <div className="absolute top-2.5 left-2.5 z-20">
          <AvailabilityStatus status={work.status} compact />
        </div>
      </div>

      {/* Editorial body */}
      <div className="flex flex-1 flex-col justify-between pt-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[var(--kohan-cat-accent)]">
            {categories.slice(0, 2).map((cat, idx) => (
              <span key={cat.slug} className="inline-flex items-center gap-1.5">
                {idx > 0 ? (
                  <span aria-hidden="true" className="opacity-40">
                    ·
                  </span>
                ) : null}
                <Link
                  href={`/classics/categories/${cat.slug}`}
                  className="hover:underline"
                >
                  {cat.title}
                </Link>
              </span>
            ))}
          </div>

          <h3 className="mt-1.5 text-base font-extrabold text-[var(--kohan-ink)] sm:text-lg">
            <Link
              href={detailHref}
              className="transition-colors hover:text-[var(--kohan-cat-accent)]"
            >
              {work.title}
            </Link>
          </h3>

          <p className="mt-0.5 text-xs font-medium text-[var(--kohan-ink-muted)]">
            {author ? (
              <Link
                href={`/classics/authors/${author.slug}`}
                className="hover:text-[var(--kohan-ink)] hover:underline"
              >
                {author.name}
              </Link>
            ) : (
              authorName
            )}{" "}
            · {TEXT_FORM_LABELS[work.textForm]}
          </p>

          <p className="mt-2.5 line-clamp-2 text-xs leading-6 text-[var(--kohan-ink-secondary)]">
            {work.shortDescription}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[var(--kohan-border)] pt-3">
          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--kohan-cat-accent)] transition-opacity hover:opacity-80"
          >
            <span>{work.ctaLabel ?? "صفحهٔ اثر"}</span>
            <ArrowLeft
              aria-hidden="true"
              className="size-3.5 transition-transform group-hover:-translate-x-0.5"
            />
          </Link>
          <span className="text-[11px] text-[var(--kohan-ink-muted)]">
            {work.era}
          </span>
        </div>
      </div>
    </article>
  );
}
