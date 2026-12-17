import Link from "next/link";
import {
  getAllCategories,
  LITERARY_REFERENCES,
} from "@/lib/classics/catalog";
import type { NavLinkItem } from "@/lib/layout/navigation";

interface ClassicalFooterProps {
  platformLinks: NavLinkItem[];
}

export function ClassicalFooter({ platformLinks }: ClassicalFooterProps) {
  const categories = getAllCategories();

  return (
    <footer className="border-t border-[var(--kohan-border)] bg-[var(--kohan-bg-elevated)] text-[var(--kohan-ink-secondary)]">
      <div className="kohan-container py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1.1fr_0.85fr]">
          {/* About Ghafaseh Classical */}
          <div>
            <p className="text-xs font-bold text-[var(--kohan-gold)]">
              بخش ادبیات کهن قفسه
            </p>
            <h2 className="mt-2 text-xl font-black text-[var(--kohan-ink)]">
              قفسه کهن
            </h2>
            <p className="mt-3 text-xs leading-7 text-[var(--kohan-ink-secondary)] sm:text-sm">
              قفسه کهن بخشی از زیست‌بوم قفسه است که برای معرفی، دسته‌بندی و
              آماده‌سازی میراث ادبی ایران — از شاهکارهای نامدار تا منظومه‌ها و
              متون کمترخوانده‌شده — بنا شده است.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold">
              <Link
                href="/classics/works"
                className="text-[var(--kohan-ink)] underline-offset-4 hover:text-[var(--kohan-gold)] hover:underline"
              >
                فهرست همه آثار
              </Link>
              <Link
                href="/classics/authors"
                className="text-[var(--kohan-ink)] underline-offset-4 hover:text-[var(--kohan-gold)] hover:underline"
              >
                شاعران و نویسندگان
              </Link>
              <Link
                href="/classics/search"
                className="text-[var(--kohan-ink)] underline-offset-4 hover:text-[var(--kohan-gold)] hover:underline"
              >
                جست‌وجو
              </Link>
            </div>
          </div>

          {/* Literary categories */}
          <div>
            <h3 className="text-sm font-extrabold text-[var(--kohan-ink)]">
              تالارهای ادبی
            </h3>
            <ul className="mt-4 grid grid-cols-1 gap-2 text-xs sm:text-sm">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/classics/categories/${category.slug}`}
                    className="inline-flex items-center gap-2 transition-colors hover:text-[var(--kohan-ink)]"
                  >
                    <span>{category.title}</span>
                    {category.isActiveSection ? (
                      <span className="text-[10px] font-bold text-[var(--kohan-gold)]">
                        (فعال)
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Sources & references */}
          <div>
            <h3 className="text-sm font-extrabold text-[var(--kohan-ink)]">
              منابع و مراجع مبنا
            </h3>
            <ul className="mt-4 space-y-3 text-xs leading-6">
              {LITERARY_REFERENCES.map((ref) => (
                <li
                  key={ref.id}
                  className="border-r border-[var(--kohan-border-ornament)] pr-3"
                >
                  <p className="font-semibold text-[var(--kohan-ink)]">
                    {ref.title}
                  </p>
                  {ref.authorOrEditor ? (
                    <p className="text-[var(--kohan-ink-muted)]">
                      {ref.authorOrEditor}
                      {ref.publisher ? ` · ${ref.publisher}` : ""}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          {/* Main Ghafaseh platform links */}
          <div>
            <h3 className="text-sm font-extrabold text-[var(--kohan-ink)]">
              پلتفرم قفسه
            </h3>
            <ul className="mt-4 space-y-2 text-xs sm:text-sm">
              {platformLinks.slice(0, 8).map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-[var(--kohan-ink)]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[var(--kohan-border)] pt-6 text-xs text-[var(--kohan-ink-muted)] sm:flex-row sm:items-center">
          <p>قفسه کهن — میراث مکتوب و ادبیات کلاسیک ایران در پلتفرم قفسه</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/classics/ferdowsi"
              className="transition-colors hover:text-[var(--kohan-ink)]"
            >
              شاهنامه‌سرا
            </Link>
            <Link
              href="/about"
              className="transition-colors hover:text-[var(--kohan-ink)]"
            >
              درباره قفسه
            </Link>
            <Link
              href="/contact"
              className="transition-colors hover:text-[var(--kohan-ink)]"
            >
              تماس با ما
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
