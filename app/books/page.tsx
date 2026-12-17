import type { Metadata } from "next";

import PublicShell from "@/components/PublicShell";
import BookArchiveFilters from "@/components/books/BookArchiveFilters";
import { getBookArchivePageData } from "@/lib/book/archive-service";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  const hasSearchOrFilter = Boolean(
    params.q || params.genre || params.author || params.translator || params.publisher || params.country || params.sort,
  );
  const pageNum = Math.max(1, Number(typeof params.page === "string" ? params.page : "1") || 1);
  const path = !hasSearchOrFilter && pageNum > 1 ? `/books?page=${pageNum}` : "/books";

  return buildPageMetadata({
    title: pageNum > 1 && !hasSearchOrFilter ? `آرشیو کتاب‌ها — صفحه ${pageNum.toLocaleString("fa-IR")}` : "آرشیو کتاب‌ها",
    description:
      "جست‌وجو، فیلتر و کشف هزاران کتاب ادبی، فلسفی، تاریخی و داستانی در قفسه؛ همراه با معرفی، مشخصات، نقل‌قول و یادداشت خوانندگان.",
    path,
    noIndex: hasSearchOrFilter,
  });
}

export default async function BooksArchivePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = await searchParams;
  const { archive, filters, options } =
    await getBookArchivePageData(resolvedSearchParams);

  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="sr-only">آرشیو کتاب‌های قفسه</h1>
        <BookArchiveFilters
          filters={filters}
          options={options}
          archive={archive}
          showDiscoveryHeader
        />
      </div>
    </PublicShell>
  );
}
