"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LITERARY_CATEGORIES } from "@/lib/classics/catalog/categories";
import type { LiteraryCategorySlug } from "@/lib/classics/catalog/types";

interface CategoryNavigationProps {
  activeSlug?: LiteraryCategorySlug;
  variant?: "strip" | "list";
  onNavigate?: () => void;
  className?: string;
}

export function CategoryNavigation({
  activeSlug,
  variant = "strip",
  onNavigate,
  className = "",
}: CategoryNavigationProps) {
  const pathname = usePathname();
  const categories = [...LITERARY_CATEGORIES].sort((a, b) => a.order - b.order);

  if (variant === "list") {
    return (
      <nav aria-label="تالارهای ادبیات کهن" className={className}>
        <ul className="space-y-1">
          {categories.map((category) => {
            const href = `/classics/categories/${category.slug}`;
            const isActive =
              activeSlug === category.slug || pathname === href;
            return (
              <li key={category.slug} data-category={category.slug}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center justify-between border-r-2 px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? "border-[var(--kohan-cat-accent)] bg-[var(--kohan-cat-soft)] font-bold text-[var(--kohan-ink)]"
                      : "border-transparent text-[var(--kohan-ink-secondary)] hover:border-[var(--kohan-cat-border)] hover:bg-[var(--kohan-surface-subtle)] hover:text-[var(--kohan-ink)]"
                  }`}
                >
                  <span>{category.title}</span>
                  {category.isActiveSection ? (
                    <span className="text-[11px] font-semibold text-[var(--kohan-cat-accent)]">
                      فعال
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav
      aria-label="تالارهای هشت‌گانهٔ ادبیات کهن"
      className={`border-b border-[var(--kohan-border)] bg-[var(--kohan-bg-elevated)] ${className}`}
    >
      <div className="kohan-container">
        <ul className="kohan-scroll-x flex items-center gap-1 overflow-x-auto py-1.5">
          {categories.map((category) => {
            const href = `/classics/categories/${category.slug}`;
            const isActive =
              activeSlug === category.slug || pathname === href;

            return (
              <li
                key={category.slug}
                data-category={category.slug}
                className="shrink-0"
              >
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:text-[13px] ${
                    isActive
                      ? "border-[var(--kohan-cat-accent)] text-[var(--kohan-cat-accent)]"
                      : "border-transparent text-[var(--kohan-ink-secondary)] hover:border-[var(--kohan-cat-border)] hover:text-[var(--kohan-ink)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: "var(--kohan-cat-accent)" }}
                  />
                  <span>{category.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
