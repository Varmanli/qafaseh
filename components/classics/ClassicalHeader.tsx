"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, Search } from "lucide-react";
import { EditableHomeRegion } from "./HomeCustomization";
import { homeText, homeLinks, type HomeCustomization } from "@/lib/classics/home-customization";
import { BrandLogo } from "@/components/BrandLogo";
import UserMenu from "@/components/layout/UserMenu";
import type { LayoutUser } from "@/components/layout/types";
import type { SiteBranding } from "@/lib/settings/types";
import type { LiteraryCategorySlug } from "@/lib/classics/catalog";
import { CategoryNavigation } from "./CategoryNavigation";
import { LiterarySearch } from "./LiterarySearch";

const PRIMARY_CLASSICAL_LINKS = [
  { label: "صفحهٔ اصلی کهن", href: "/classics" },
  { label: "همه آثار", href: "/classics/works" },
  { label: "شاعران و نویسندگان", href: "/classics/authors" },
  { label: "جست‌وجو", href: "/classics/search" },
];

interface ClassicalHeaderProps {
  customization?: HomeCustomization;
  branding: SiteBranding;
  user: LayoutUser | null;
  isAdmin: boolean;
  activeCategorySlug?: LiteraryCategorySlug;
  homepage?: boolean;
}

export function ClassicalHeader({
  branding,
  customization,
  user,
  isAdmin,
  activeCategorySlug,
  homepage = false,
}: ClassicalHeaderProps) {
  const pathname = usePathname();
  const links = customization ? homeLinks(customization, "header", "menu") : homepage ? [
    { label: "خانه", href: "/classics" },
    { label: "شاعران و نویسندگان", href: "/classics/authors" },
    { label: "آثار", href: "/classics/works" },
    { label: "جهان‌های ادبی", href: "/classics/categories" },
    { label: "درباره قفسه", href: pathname === "/classics" ? "#about-classics" : "/classics#about-classics" },
  ] : PRIMARY_CLASSICAL_LINKS;

  function isActive(href: string) {
    if (href === "/classics") return pathname === "/classics";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <EditableHomeRegion as="header" region="header" className="sticky top-0 z-40 border-b border-[var(--kohan-border)] bg-[var(--kohan-bg)]">
      {/* Top ecosystem bar: Ghafaseh platform bridge */}
      <div className={`${homepage ? "hidden " : ""}border-b border-[var(--kohan-border)] bg-[var(--kohan-bg-elevated)]`}>
        <div className="kohan-container flex h-9 items-center justify-between gap-3 text-[11px] text-[var(--kohan-ink-muted)] sm:text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/"
              className="font-semibold text-[var(--kohan-ink-secondary)] transition-colors hover:text-[var(--kohan-ink)]"
            >
              بازگشت به قفسه
            </Link>
            <span aria-hidden="true" className="opacity-40">
              /
            </span>
            <span className="truncate">
              بخش ادبیات کهن و میراث مکتوب ایران
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/classics/works/shahnameh"
              className="hidden font-semibold text-[var(--kohan-gold)] transition-opacity hover:opacity-80 sm:inline"
            >
              شاهنامه‌سرا
            </Link>
            <Link
              href="/books"
              className="hidden transition-colors hover:text-[var(--kohan-ink)] md:inline"
            >
              کتابخانهٔ قفسه
            </Link>
          </div>
        </div>
      </div>

      {/* Main classical masthead */}
      <div className="kohan-container">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand + Classical Identity */}
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Link
              href="/"
              aria-label={`صفحهٔ اصلی ${branding.siteName || "قفسه"}`}
              className="shrink-0"
            >
              <BrandLogo
                logoUrl={customization ? homeText(customization, "header", "logo") || branding.logoUrl : branding.logoUrl}
                logoLightUrl={customization && homeText(customization, "header", "logo") ? null : branding.logoLightUrl}
                logoDarkUrl={customization && homeText(customization, "header", "logo") ? null : branding.logoDarkUrl}
                siteName={branding.siteName}
                size="mobile"
              />
            </Link>

            <span
              aria-hidden="true"
              className="h-6 w-px shrink-0 bg-[var(--kohan-border-strong)]"
            />

            <Link
              href="/classics"
              className="group flex min-w-0 flex-col"
            >
              <span className="text-base font-black tracking-tight text-[var(--kohan-ink)] transition-colors group-hover:text-[var(--kohan-gold)] sm:text-lg">
                {customization ? homeText(customization, "header", "title") : "قفسه کهن"}
              </span>
              <span className="hidden text-[11px] text-[var(--kohan-ink-muted)] sm:block">
                {customization ? homeText(customization, "header", "subtitle") : "گنجینهٔ ادبیات کهن ایران"}
              </span>
            </Link>
          </div>

          {/* Primary desktop links */}
          <nav
            aria-label="ناوبری اصلی قفسه کهن"
            className="hidden items-center gap-1 xl:flex"
          >
            {links.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`px-3 py-2 text-sm transition-colors ${
                    active
                      ? "font-bold text-[var(--kohan-gold)]"
                      : "font-medium text-[var(--kohan-ink-secondary)] hover:text-[var(--kohan-ink)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Search, account and navigation */}
          <div className="classical-header-actions flex shrink-0 items-center gap-2">
            <div className={homepage ? "hidden" : "hidden w-56 xl:block"}>
              <LiterarySearch compact placeholder="جست‌وجو در آثار و شاعران..." />
            </div>

            <Link
              href="/classics/search"
              aria-label="جست‌وجو در قفسه کهن"
              className={`classical-icon-button inline-flex size-9 items-center justify-center border border-[var(--kohan-border)] bg-[var(--kohan-surface)] text-[var(--kohan-ink-secondary)] transition-colors hover:border-[var(--kohan-gold)] hover:text-[var(--kohan-ink)] ${homepage ? "" : "xl:hidden"}`}
            >
              <Search className="size-4" aria-hidden="true" />
            </Link>

            <div>
              {user ? (
                <UserMenu user={user} isAdmin={isAdmin} compact />
              ) : (
                <Link
                  href={`/auth/login?redirect=${encodeURIComponent(pathname || "/classics")}`}
                  className="inline-flex h-9 items-center border border-[var(--kohan-border-strong)] bg-[var(--kohan-surface)] px-3 text-xs font-semibold text-[var(--kohan-ink)] transition-colors hover:border-[var(--kohan-gold)]"
                >
                  <LogIn className="size-4 sm:hidden" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">{homepage ? "ورود / ثبت‌نام" : "ورود"}</span>
                </Link>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Category navigation bar (desktop & scrollable tablet/mobile strip) */}
      {!homepage && <CategoryNavigation activeSlug={activeCategorySlug} variant="strip" />}

    </EditableHomeRegion>
  );
}
