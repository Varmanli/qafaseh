import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCategoryArtwork } from "@/lib/classics/artwork/registry";
import {
  getCategoryWorkCount,
  toPersianDigits,
  type LiteraryCategory,
} from "@/lib/classics/catalog";

interface CategoryCardProps {
  category: LiteraryCategory;
  variant?: "featured" | "editorial" | "compact";
  className?: string;
}

export function CategoryCard({
  category,
  variant = "editorial",
  className = "",
}: CategoryCardProps) {
  const workCount = getCategoryWorkCount(category.slug);
  const href = `/classics/categories/${category.slug}`;
  const artwork = getCategoryArtwork(category.slug);

  if (variant === "featured") {
    return (
      <article
        data-category={category.slug}
        className={`group relative overflow-hidden border border-[var(--kohan-cat-border)] bg-[var(--kohan-surface)] transition-colors hover:border-[var(--kohan-cat-accent)] ${className}`}
      >
        <div
          aria-hidden="true"
          className="h-1 w-full"
          style={{ backgroundColor: "var(--kohan-cat-accent)" }}
        />
        <Link
          href={href}
          className="grid h-full grid-cols-1 md:grid-cols-[1.05fr_0.95fr]"
        >
          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-bold text-[var(--kohan-cat-accent)]">
                  تالار نخست · فعال
                </span>
                <span
                  aria-hidden="true"
                  className="text-[var(--kohan-border-strong)]"
                >
                  |
                </span>
                <span className="text-[var(--kohan-ink-muted)]">
                  {toPersianDigits(workCount)} اثر در فهرست
                </span>
              </div>

              <h3 className="mt-4 text-2xl font-black text-[var(--kohan-ink)] transition-colors group-hover:text-[var(--kohan-cat-accent)] sm:text-3xl">
                {category.title}
              </h3>

              <p className="mt-2 text-sm font-medium text-[var(--kohan-cat-secondary)]">
                {category.subtitle}
              </p>

              <p className="mt-4 text-sm leading-8 text-[var(--kohan-ink-secondary)]">
                {category.shortDescription}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[var(--kohan-border)] pt-4">
              <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--kohan-cat-accent)]">
                <span>ورود به تالار {category.title}</span>
                <ArrowLeft
                  aria-hidden="true"
                  className="size-4 transition-transform group-hover:-translate-x-1"
                />
              </span>
              <span className="text-xs text-[var(--kohan-ink-muted)]">
                {category.accent.toneLabel}
              </span>
            </div>
          </div>

          <div className="relative min-h-56 overflow-hidden border-t border-[var(--kohan-border)] md:min-h-full md:border-t-0 md:border-r">
            {artwork.src ? (
              <Image
                src={artwork.src}
                alt={artwork.alt}
                fill
                sizes="(max-width: 768px) 100vw, 45vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : null}
          </div>
        </Link>
      </article>
    );
  }

  if (variant === "compact") {
    return (
      <article
        data-category={category.slug}
        className={`group kohan-surface-interactive relative overflow-hidden ${className}`}
      >
        <Link
          href={href}
          className="grid h-full grid-cols-[104px_1fr] sm:grid-cols-[120px_1fr]"
        >
          <div className="relative h-full min-h-32 overflow-hidden border-l border-[var(--kohan-border)] bg-[var(--kohan-surface-subtle)]">
            {artwork.src ? (
              <Image
                src={artwork.src}
                alt={artwork.alt}
                fill
                sizes="140px"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
              />
            ) : null}
            <span
              aria-hidden="true"
              className="absolute inset-y-0 right-0 w-1"
              style={{ backgroundColor: "var(--kohan-cat-accent)" }}
            />
          </div>

          <div className="flex flex-col justify-between p-4">
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--kohan-ink-muted)]">
                <span>{toPersianDigits(workCount)} اثر</span>
              </div>
              <h3 className="mt-1.5 text-base font-extrabold text-[var(--kohan-ink)] transition-colors group-hover:text-[var(--kohan-cat-accent)]">
                {category.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-6 text-[var(--kohan-ink-secondary)]">
                {category.shortDescription}
              </p>
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-xs font-bold text-[var(--kohan-cat-accent)]">
              <span>گشودن تالار</span>
              <ArrowLeft
                aria-hidden="true"
                className="size-3.5 transition-transform group-hover:-translate-x-0.5"
              />
            </div>
          </div>
        </Link>
      </article>
    );
  }

  /* Editorial museum gallery card with full-bleed miniature painting */
  return (
    <article
      data-category={category.slug}
      className={`group relative overflow-hidden border border-[var(--kohan-border)] bg-[#0e1013] transition-colors hover:border-[var(--kohan-cat-accent)] ${className}`}
    >
      <Link
        href={href}
        className="relative flex min-h-72 h-full flex-col justify-end p-5 sm:min-h-80 sm:p-6"
      >
        {artwork.src ? (
          <Image
            src={artwork.src}
            alt={artwork.alt}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="kohan-editorial-scrim absolute inset-0"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 z-10 h-1"
          style={{ backgroundColor: "var(--kohan-cat-accent)" }}
        />

        <div className="relative z-10 text-[#f3efe6]">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#d6d1c7]">
            <span>تالار {toPersianDigits(category.order)}</span>
            <span>{toPersianDigits(workCount)} اثر در فهرست</span>
          </div>

          <h3 className="mt-2 text-xl font-black text-[#f3efe6] transition-colors group-hover:text-[#e2be74]">
            {category.title}
          </h3>

          <p className="mt-2 line-clamp-2 text-xs leading-6 text-[#dad5cc] sm:text-[13px]">
            {category.shortDescription}
          </p>

          <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#e2be74]">
            <span>مشاهدهٔ تالار</span>
            <ArrowLeft
              aria-hidden="true"
              className="size-3.5 transition-transform group-hover:-translate-x-0.5"
            />
          </div>
        </div>
      </Link>
    </article>
  );
}
