import Link from "next/link";
import { ArrowLeft, BookMarked, FileText } from "lucide-react";
import {
  toPersianDigits,
  type WorkSection,
  type WorkSectionKind,
} from "@/lib/classics/catalog";
import { EmptyState } from "./EmptyState";

const SECTION_KIND_LABELS: Record<WorkSectionKind, string> = {
  book: "بخش اصلی",
  chapter: "فصل / پادشاهی",
  section: "بخش",
  subsection: "زیربخش",
  story: "داستان",
  poem: "شعر",
};

interface WorkTableOfContentsProps {
  sections?: WorkSection[];
  workTitle: string;
}

export function WorkTableOfContents({
  sections,
  workTitle,
}: WorkTableOfContentsProps) {
  if (!sections || sections.length === 0) {
    return (
      <EmptyState
        title={`فهرست بخش‌های «${workTitle}» هنوز بارگذاری نشده است`}
        description="ساختار سلسله‌مراتبی فصل‌ها، داستان‌ها و اشعار این اثر پس از آماده‌سازی نسخهٔ مرجع در این بخش نمایش داده خواهد شد."
      />
    );
  }

  const topLevel = sections
    .filter((section) => section.parentId === null)
    .sort((a, b) => a.order - b.order);

  const childrenByParent = new Map<string, WorkSection[]>();
  for (const section of sections) {
    if (!section.parentId) continue;
    const list = childrenByParent.get(section.parentId) ?? [];
    list.push(section);
    childrenByParent.set(section.parentId, list);
  }

  return (
    <div className="divide-y divide-[var(--kohan-border)] border border-[var(--kohan-border)] bg-[var(--kohan-surface)]">
      {topLevel.map((root, index) => {
        const children = (childrenByParent.get(root.id) ?? []).sort(
          (a, b) => a.order - b.order,
        );

        return (
          <div key={root.id} className="p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="flex items-start gap-3.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center border border-[var(--kohan-cat-border)] bg-[var(--kohan-cat-soft)] text-xs font-extrabold text-[var(--kohan-cat-accent)]">
                  {toPersianDigits(index + 1)}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-[var(--kohan-ink)] sm:text-lg">
                      {root.title}
                    </h3>
                    {root.kind ? (
                      <span className="border border-[var(--kohan-border)] bg-[var(--kohan-surface-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--kohan-ink-muted)]">
                        {SECTION_KIND_LABELS[root.kind]}
                      </span>
                    ) : null}
                  </div>
                  {root.subtitle ? (
                    <p className="mt-1.5 text-xs leading-7 text-[var(--kohan-ink-secondary)] sm:text-sm">
                      {root.subtitle}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="shrink-0">
                {root.href ? (
                  <Link
                    href={root.href}
                    className="inline-flex items-center gap-1.5 border border-[var(--kohan-cat-border)] bg-[var(--kohan-cat-soft)] px-3 py-1.5 text-xs font-bold text-[var(--kohan-cat-accent)] transition-opacity hover:opacity-85"
                  >
                    <span>مشاهدهٔ بخش فعال</span>
                    <ArrowLeft aria-hidden="true" className="size-3.5" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--kohan-ink-muted)]">
                    <BookMarked aria-hidden="true" className="size-3.5" />
                    <span>متن در فاز بعدی</span>
                  </span>
                )}
              </div>
            </div>

            {children.length > 0 ? (
              <ul className="mt-4 space-y-2 border-r-2 border-[var(--kohan-border)] pr-4 sm:mr-11">
                {children.map((child) => (
                  <li
                    key={child.id}
                    className="flex flex-col justify-between gap-2 bg-[var(--kohan-bg-elevated)] px-3.5 py-2.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-2.5">
                      <FileText
                        aria-hidden="true"
                        className="mt-1 size-3.5 shrink-0 text-[var(--kohan-ink-muted)]"
                      />
                      <div>
                        <p className="text-xs font-bold text-[var(--kohan-ink)] sm:text-sm">
                          {child.title}
                        </p>
                        {child.subtitle ? (
                          <p className="mt-0.5 text-[11px] leading-6 text-[var(--kohan-ink-muted)]">
                            {child.subtitle}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {child.href ? (
                      <Link
                        href={child.href}
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[var(--kohan-cat-accent)] hover:underline"
                      >
                        <span>گشودن</span>
                        <ArrowLeft aria-hidden="true" className="size-3" />
                      </Link>
                    ) : (
                      <span className="shrink-0 text-[11px] text-[var(--kohan-ink-muted)]">
                        به‌زودی
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
