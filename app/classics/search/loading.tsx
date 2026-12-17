export default function ClassicalSearchLoading() {
  return (
    <div
      dir="rtl"
      className="classical-root classical-home classical-directory min-h-screen"
    >
      <div className="classical-search-page" aria-busy="true" aria-label="در حال بارگذاری جست‌وجو">
        <div className="search-editorial-header">
          <div className="h-4 w-36 rounded bg-[var(--kohan-surface-muted)]" />
          <div className="mt-4 h-9 w-64 rounded bg-[var(--kohan-surface-muted)]" />
          <div className="mt-3 h-4 w-80 max-w-full rounded bg-[var(--kohan-surface-muted)]" />
        </div>
        <div className="search-main-panel">
          <div className="search-skeleton-bar" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="search-skeleton-card" />
          <div className="search-skeleton-card" />
          <div className="search-skeleton-card" />
          <div className="search-skeleton-card" />
        </div>
      </div>
    </div>
  );
}
