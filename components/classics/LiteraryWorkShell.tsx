import type { ReactNode } from "react";
import Link from "next/link";
import { BookOpen, ScrollText, Users } from "lucide-react";
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs";
import { ClassicalShell } from "./ClassicalShell";
import { SiteChromeProvider } from "./ferdowsi/site-chrome-context";
import {
  getPrimaryCategoryForWork,
  type ClassicalWork,
} from "@/lib/classics/catalog";
import {
  resolveWorkCapabilities,
  type WorkCapabilityKey,
} from "@/lib/classics/catalog/capabilities";
import "@/app/classics/homepage.css";
import "@/app/classics/directory.css";
import "@/app/classics/editorial-pages.css";
import "@/app/classics/work-shell.css";

interface LiteraryWorkShellProps {
  work: ClassicalWork;
  activeTab: WorkCapabilityKey;
  hasAuthorizedOriginalText?: boolean;
  preview?: string;
  /** Additional breadcrumb segments after the work title */
  breadcrumbsTail?: BreadcrumbItem[];
  /** Compact mode for distraction-free reading */
  compactHeader?: boolean;
  /** Wrap children with SiteChromeProvider for preserved encyclopedia components */
  preserveEncyclopediaStyles?: boolean;
  sectionHeader?: ReactNode;
  children: ReactNode;
}

export function LiteraryWorkShell({
  work,
  activeTab,
  hasAuthorizedOriginalText = false,
  preview,
  breadcrumbsTail = [],
  compactHeader = false,
  preserveEncyclopediaStyles = false,
  children,
  sectionHeader,
}: LiteraryWorkShellProps) {
  const primaryCategory = getPrimaryCategoryForWork(work.id);
  const allCapabilities = resolveWorkCapabilities(work, {
    hasAuthorizedOriginalText,
    preview,
  }).filter((item) => item.visible);

  // Keep primary work navigation focused; sources lives as a secondary link on the hub/footer
  const primaryNavCapabilities = allCapabilities.filter(
    (item) => item.key !== "sources",
  );
  const workLabel = work.slug === "shahnameh" ? "شاهنامه‌سرا" : work.title;

  const breadcrumbs: BreadcrumbItem[] = [
    { label: "قفسه", href: "/" },
    { label: "قفسه کهن", href: "/classics" },
    ...(breadcrumbsTail.length > 0
      ? [{ label: workLabel, href: `/classics/works/${work.slug}` }]
      : [{ label: workLabel }]),
    ...breadcrumbsTail,
  ];

  return (
    <ClassicalShell activeCategorySlug={primaryCategory?.slug} directory>
      <div className={`work-shell${work.slug === "shahnameh" && !compactHeader ? " work-shell-shahnameh" : ""}`}>
        {work.slug === "shahnameh" && !compactHeader ? <header className={`shahnameh-context-header${sectionHeader ? " has-section-heading" : ""}`}><nav className="shahnameh-primary-nav" aria-label="بخش‌های شاهنامه">
          <Link href={`/classics/works/${work.slug}`} className="shahnameh-nav-brand"><span className="shahnameh-brand-icon"><BookOpen size={22} strokeWidth={1.4} aria-hidden="true" /></span><span><small>در گنجینهٔ فردوسی</small><strong>شاهنامه‌سرا</strong></span></Link>
          <div>
            {hasAuthorizedOriginalText && <Link href={`/classics/works/${work.slug}/read${preview ? "?preview="+encodeURIComponent(preview):""}`} aria-current={["overview", "original-text"].includes(activeTab) ? "page" : undefined}><BookOpen size={18} aria-hidden="true" />فهرست کامل</Link>}
            <Link href={`/classics/works/${work.slug}/stories`} aria-current={activeTab === "stories" ? "page" : undefined}><ScrollText size={18} aria-hidden="true" />روایت‌ها</Link>
            <Link href={`/classics/works/${work.slug}/characters`} aria-current={activeTab === "characters" ? "page" : undefined}><Users size={18} aria-hidden="true" />شخصیت‌ها</Link>
          </div>
        </nav>{sectionHeader}</header> : null}
        {work.slug !== "shahnameh" || compactHeader ? <div className="work-shell-top">
          <div className="work-shell-container">
            {breadcrumbsTail.length > 0 ? (
              <Breadcrumbs
                items={breadcrumbs}
                className="work-shell-breadcrumbs"
              />
            ) : null}

            {!compactHeader && primaryNavCapabilities.length > 1 ? (
              <div className="work-nav-row">
                <Link
                  href={`/classics/works/${work.slug}`}
                  className="work-brand-mark"
                >
                  {workLabel}
                </Link>
                <span className="work-brand-divider" aria-hidden="true" />
                <nav
                  className="work-nav-strip"
                  aria-label={`ناوبری ${workLabel}`}
                >
                  {primaryNavCapabilities.map((cap) => {
                    const isActive = cap.key === activeTab;
                    const label =
                      cap.key === "overview" && work.slug !== "shahnameh"
                        ? "معرفی"
                        : cap.label;
                    return (
                      <Link
                        key={cap.key}
                        href={cap.href}
                        aria-current={isActive ? "page" : undefined}
                        className={`work-nav-link${isActive ? " is-active" : ""}`}
                      >
                        {label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ) : null}
          </div>
        </div> : null}

        <div
          className={
            preserveEncyclopediaStyles
              ? "work-shell-body work-encyclopedia-scope"
              : "work-shell-body"
          }
        >
          {preserveEncyclopediaStyles ? (
            <SiteChromeProvider>{children}</SiteChromeProvider>
          ) : (
            children
          )}
        </div>
      </div>
    </ClassicalShell>
  );
}
