import type { Metadata } from "next";
import { ClassicalDirectory } from "@/components/classics/ClassicalDirectory";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import type { DirectorySearchParams } from "@/lib/classics/catalog/directory";
import "@/app/classics/homepage.css";
import "@/app/classics/directory.css";

export const metadata: Metadata = {
  title: "همه آثار | قفسه کهن",
  description:
    "فهرست جامع آثار ادبیات کهن ایران در قفسه کهن؛ قابل جست‌وجو و فیلتر بر اساس تالار ادبی، قالب نظم و نثر و وضعیت انتشار.",
  alternates: { canonical: "/classics/works" },
};

export const dynamic = "force-dynamic";

export default async function ClassicalWorksPage({ searchParams }: { searchParams: Promise<DirectorySearchParams> }) {
  return (
    <ClassicalShell directory>
      <ClassicalDirectory kind="works" searchParams={await searchParams} />
    </ClassicalShell>
  );
}
