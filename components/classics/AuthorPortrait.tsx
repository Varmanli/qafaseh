import Image from "next/image";
import { getAuthorArtwork } from "@/lib/classics/artwork/registry";
import type { ClassicalAuthor } from "@/lib/classics/catalog";

interface AuthorPortraitProps {
  author: ClassicalAuthor;
  sizes?: string;
  priority?: boolean;
  showInterpretationLabel?: boolean;
  className?: string;
}

/**
 * Consistent 3:4 portrait presentation for classical Persian authors.
 * Clearly distinguishes artistic literary interpretations from historical
 * photographs, and provides a refined illuminated medallion fallback when
 * a portrait commission is pending.
 */
export function AuthorPortrait({
  author,
  sizes = "(max-width: 640px) 50vw, 25vw",
  priority = false,
  showInterpretationLabel = false,
  className = "",
}: AuthorPortraitProps) {
  const registryEntry = getAuthorArtwork(author.id);
  const src = registryEntry?.src ?? author.portrait.src ?? null;
  const primarySlug = author.categorySlugs[0] ?? "epic-mythology";
  const initialLetter = author.name.trim().slice(0, 1);

  return (
    <div
      data-category={primarySlug}
      className={`relative aspect-[3/4] w-full overflow-hidden border border-[var(--kohan-border-ornament)] bg-[var(--kohan-surface-subtle)] ${className}`}
    >
      {src ? (
        <>
          <Image
            src={src}
            alt={registryEntry?.alt ?? author.portrait.alt}
            fill
            sizes={sizes}
            priority={priority}
            style={
              registryEntry?.objectPosition
                ? { objectPosition: registryEntry.objectPosition }
                : undefined
            }
            className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
          />
          {showInterpretationLabel ? (
            <span className="absolute right-2.5 bottom-2.5 border border-white/20 bg-black/65 px-2 py-0.5 text-[10px] font-medium text-[#f3efe6]">
              بازآفرینی هنری
            </span>
          ) : null}
        </>
      ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-between bg-[var(--kohan-bg-elevated)] p-5 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 border border-[var(--kohan-border-ornament)]"
          />
          <span className="relative z-10 text-[10px] font-semibold text-[var(--kohan-ink-muted)]">
            {author.era}
          </span>

          {/* Illuminated arched medallion */}
          <div
            aria-hidden="true"
            className="relative z-10 flex size-24 items-center justify-center rounded-t-full border border-[var(--kohan-cat-border)] bg-[var(--kohan-cat-soft)] text-4xl font-black text-[var(--kohan-cat-accent)]"
          >
            {initialLetter}
          </div>

          <div className="relative z-10">
            <p className="text-xs font-bold text-[var(--kohan-ink-secondary)]">
              {author.role}
            </p>
            <p className="mt-0.5 text-[10px] text-[var(--kohan-ink-muted)]">
              در انتظار نگارهٔ هنری
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
