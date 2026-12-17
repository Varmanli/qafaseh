"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function ClassicalSearchError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      dir="rtl"
      className="classical-root classical-home classical-directory flex min-h-[60vh] items-center justify-center px-6 py-16"
    >
      <div className="search-notice-box max-w-lg">
        <h2>خطایی در بارگذاری جست‌وجو رخ داد</h2>
        <p>
          در حال حاضر امکان نمایش نتایج جست‌وجو فراهم نیست. لطفاً دوباره تلاش
          کنید یا به صفحهٔ اصلی قفسه کهن بازگردید.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="home-button home-primary"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>تلاش دوباره</span>
          </button>
          <Link href="/classics" className="home-button home-secondary">
            بازگشت به قفسه کهن
          </Link>
        </div>
      </div>
    </div>
  );
}
