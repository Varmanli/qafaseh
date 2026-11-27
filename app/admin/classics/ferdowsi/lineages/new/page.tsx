import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/classics/ferdowsi/admin/admin-page-header";
import { LineageForm } from "@/components/classics/ferdowsi/admin/lineage-form";
import { getCharacterOptions } from "@/lib/classics/ferdowsi/character-relations";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";

export const metadata: Metadata = {
  title: "ایجاد تبارنامه",
};

export const dynamic = "force-dynamic";

export default async function NewLineagePage() {
  const characters = await readCharacters();

  return (
    <>
      <AdminPageHeader
        title="ایجاد تبارنامه"
        description="یک lineage بساز، شخصیت‌های عضو را انتخاب کن و وضعیت انتشار را تعیین کن."
      />
      <LineageForm characterOptions={getCharacterOptions(characters)} />
    </>
  );
}
