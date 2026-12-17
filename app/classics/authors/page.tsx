import type { Metadata } from "next";
import { ClassicalDirectory } from "@/components/classics/ClassicalDirectory";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import type { DirectorySearchParams } from "@/lib/classics/catalog/directory";
import "@/app/classics/homepage.css";
import "@/app/classics/directory.css";

export const metadata: Metadata = {
  title: "شاعران و نویسندگان | قفسه کهن",
  description:
    "آشنایی با شاعران، حماسه‌سرایان، تاریخ‌نگاران و نویسندگان برجستهٔ ادبیات کهن ایران در قفسه کهن.",
  alternates: { canonical: "/classics/authors" },
};

export const dynamic = "force-dynamic";

export default async function ClassicalAuthorsPage({ searchParams }: { searchParams: Promise<DirectorySearchParams> }) {
  return (
    <ClassicalShell directory>
      <ClassicalDirectory kind="authors" searchParams={await searchParams} />
    </ClassicalShell>
  );
}
