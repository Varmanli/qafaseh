import {
  WORK_TAB_LABELS,
  type WorkNavigationTabKey,
} from "@/lib/classics/catalog";

interface WorkNavigationProps {
  tabs: WorkNavigationTabKey[];
  className?: string;
}

export function WorkNavigation({ tabs, className = "" }: WorkNavigationProps) {
  if (!tabs.length) return null;

  return (
    <nav
      aria-label="ناوبری بخش‌های اثر"
      className={`border-b border-[var(--kohan-border)] bg-[var(--kohan-bg-elevated)] ${className}`}
    >
      <div className="kohan-container">
        <ul className="kohan-scroll-x flex items-center gap-1 overflow-x-auto py-1">
          {tabs.map((tab, index) => (
            <li key={tab} className="shrink-0">
              <a
                href={`#work-${tab}`}
                className={`inline-flex items-center border-b-2 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap transition-colors sm:text-sm ${
                  index === 0
                    ? "border-[var(--kohan-cat-accent)] text-[var(--kohan-cat-accent)]"
                    : "border-transparent text-[var(--kohan-ink-secondary)] hover:border-[var(--kohan-cat-border)] hover:text-[var(--kohan-ink)]"
                }`}
              >
                {WORK_TAB_LABELS[tab]}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
