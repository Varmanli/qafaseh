import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  getAuthorProfileHref,
  getCategoryBySlug,
  getWorksByAuthor,
  toPersianDigits,
  type ClassicalAuthor,
} from "@/lib/classics/catalog";
import { AuthorPortrait } from "./AuthorPortrait";

interface AuthorCardProps {
  author: ClassicalAuthor;
  compact?: boolean;
  className?: string;
}

export function AuthorCard({
  author,
  compact = false,
  className = "",
}: AuthorCardProps) {
  const works = getWorksByAuthor(author.id);
  const primarySlug = author.categorySlugs[0] ?? "epic-mythology";
  const profileHref = getAuthorProfileHref(author);

  return (
    <article
      data-category={primarySlug}
      className={`group flex h-full flex-col border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-3.5 transition-colors hover:border-[var(--kohan-cat-border)] ${className}`}
    >
      {/* Portrait-oriented 3:4 image */}
      <Link href={profileHref} className="block">
        <AuthorPortrait author={author} />
      </Link>

      <div className="flex flex-1 flex-col justify-between pt-4">
        <div>
          <p className="text-[11px] font-semibold text-[var(--kohan-cat-accent)]">
            {author.era}
          </p>

          <h3 className="mt-1 text-lg font-extrabold text-[var(--kohan-ink)]">
            <Link
              href={profileHref}
              className="transition-colors hover:text-[var(--kohan-cat-accent)]"
            >
              {author.name}
            </Link>
          </h3>

          <p className="mt-0.5 text-xs font-medium text-[var(--kohan-ink-muted)]">
            {author.role}
          </p>

          {!compact ? (
            <p className="mt-2.5 line-clamp-2 text-xs leading-6 text-[var(--kohan-ink-secondary)]">
              {author.shortBio}
            </p>
          ) : null}
        </div>

        <div className="mt-4 border-t border-[var(--kohan-border)] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {author.categorySlugs.slice(0, 1).map((slug) => {
                const cat = getCategoryBySlug(slug);
                if (!cat) return null;
                return (
                  <Link
                    key={slug}
                    href={`/classics/categories/${slug}`}
                    className="border border-[var(--kohan-border)] bg-[var(--kohan-surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--kohan-ink-secondary)] transition-colors hover:border-[var(--kohan-gold)] hover:text-[var(--kohan-ink)]"
                  >
                    {cat.title}
                  </Link>
                );
              })}
            </div>

            <Link
              href={profileHref}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--kohan-cat-accent)] hover:underline"
            >
              <span>
                {works.length > 0
                  ? `${toPersianDigits(works.length)} اثر`
                  : "مشاهدهٔ پرونده"}
              </span>
              <ArrowLeft
                aria-hidden="true"
                className="size-3.5 transition-transform group-hover:-translate-x-0.5"
              />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
