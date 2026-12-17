import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  getCategoryArtwork,
  getHeroArtwork,
} from "@/lib/classics/artwork/registry";
import type { LiteraryCategorySlug } from "@/lib/classics/catalog";
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs";

interface HeroAction {
  label: string;
  href: string;
}

interface LiteraryHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  primaryAction?: HeroAction;
  secondaryAction?: HeroAction;
  artworkKey?: string;
  artworkCaption?: string;
  categorySlug?: LiteraryCategorySlug;
  breadcrumbs?: BreadcrumbItem[];
  badge?: string;
  highlights?: string[];
}

export function LiteraryHero({
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  artworkCaption,
  categorySlug,
  breadcrumbs,
  badge,
  highlights,
}: LiteraryHeroProps) {
  const artwork = categorySlug
    ? getCategoryArtwork(categorySlug)
    : getHeroArtwork("home-hero");

  return (
    <section
      data-category={categorySlug}
      className="relative overflow-hidden border-b border-[var(--kohan-border)] bg-[#0e1013] text-[#f3efe6]"
    >
      {categorySlug ? (
        <div
          aria-hidden="true"
          className="relative z-20 h-1 w-full"
          style={{ backgroundColor: "var(--kohan-cat-accent)" }}
        />
      ) : null}

      {/* Full-bleed cinematic Persian literary illustration */}
      {artwork.src ? (
        <div className="absolute inset-0">
          <Image
            src={artwork.src}
            alt={artwork.alt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div aria-hidden="true" className="kohan-hero-scrim absolute inset-0" />
        </div>
      ) : null}

      <div className="kohan-container relative z-10 py-10 sm:py-14 lg:py-20">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <div className="mb-7 [&_a]:text-[#d5d0c7] [&_a:hover]:text-white [&_li]:text-[#b8b3aa] [&_span[aria-current='page']]:text-[#f3efe6]">
            <Breadcrumbs items={breadcrumbs} />
          </div>
        ) : null}

        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          {/* Editorial typography column */}
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <p className="flex items-center gap-2 text-xs font-bold text-[#e2be74]">
                <span
                  aria-hidden="true"
                  className="inline-block h-px w-7 bg-[#e2be74]"
                />
                <span>{eyebrow}</span>
              </p>

              {badge ? (
                <span className="border border-[#cfa657]/45 bg-black/45 px-2.5 py-0.5 text-[11px] font-semibold text-[#f3efe6]">
                  {badge}
                </span>
              ) : null}
            </div>

            <h1 className="mt-4 text-3xl font-black leading-[1.32] tracking-tight text-[#f3efe6] sm:text-4xl lg:text-[3.1rem]">
              {title}
            </h1>

            <p className="mt-4 text-sm leading-8 text-[#dedad1] sm:text-base sm:leading-9">
              {description}
            </p>

            {highlights && highlights.length > 0 ? (
              <ul className="mt-6 space-y-2 border-r-2 border-[#cfa657]/70 pr-4 text-xs leading-7 text-[#d8d4cb] sm:text-sm">
                {highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}

            {primaryAction || secondaryAction ? (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {primaryAction ? (
                  <Link
                    href={primaryAction.href}
                    className="inline-flex min-h-11 items-center justify-center gap-2 bg-[#f3efe6] px-6 py-2.5 text-sm font-black text-[#121418] transition-opacity hover:opacity-90"
                  >
                    <span>{primaryAction.label}</span>
                    <ArrowLeft aria-hidden="true" className="size-4" />
                  </Link>
                ) : null}

                {secondaryAction ? (
                  <Link
                    href={secondaryAction.href}
                    className="inline-flex min-h-11 items-center justify-center border border-white/30 bg-black/35 px-5 py-2.5 text-sm font-semibold text-[#f3efe6] transition-colors hover:border-[#cfa657] hover:bg-black/55"
                  >
                    {secondaryAction.label}
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Subtle artwork caption anchored at the bottom-left on desktop */}
          {artworkCaption ? (
            <div className="hidden justify-end lg:flex">
              <p className="max-w-xs border-r border-[#cfa657]/50 bg-black/45 px-3.5 py-2 text-[11px] leading-6 text-[#d8d4cb]">
                {artworkCaption}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
