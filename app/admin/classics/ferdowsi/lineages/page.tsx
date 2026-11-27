import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/classics/ferdowsi/admin/admin-page-header";
import { LineagesList } from "@/components/classics/ferdowsi/admin/lineages-list";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { readLineages } from "@/lib/classics/ferdowsi/lineage-store";

export const metadata: Metadata = {
  title: "مدیریت تبارنامه‌ها",
};

export const dynamic = "force-dynamic";

export default async function AdminLineagesPage() {
  const [lineages, characters] = await Promise.all([
    readLineages(),
    readCharacters(),
  ]);

  return (
    <>
      <AdminPageHeader
        title="تبارنامه‌ها"
        description="ساخت، ویرایش و انتشار lineageهای قابل نمایش در صفحه عمومی."
        actionHref="/admin/classics/ferdowsi/lineages/new"
        actionLabel="ایجاد تبارنامه"
      />
      <LineagesList
        lineages={lineages.map((lineage) => ({
          ...lineage,
          characterCount: characters.filter(
            (character) => character.lineageId === lineage.id,
          ).length,
        }))}
      />
    </>
  );
}
