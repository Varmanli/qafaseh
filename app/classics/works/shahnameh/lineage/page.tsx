import { IllustratedBanner } from "@/components/classics/IllustratedBanner";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/classics/EmptyState";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import { ClassicsWorld } from "@/components/classics/World";
import { LineageSection } from "@/components/classics/ferdowsi/lineage-section";
import { getWorkBySlug } from "@/lib/classics/catalog";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { buildApprovedLineageTrees } from "@/lib/classics/ferdowsi/character-relations";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { readLineages } from "@/lib/classics/ferdowsi/lineage-store";
import { readRelationships } from "@/lib/classics/ferdowsi/relationship-store";
import { publicEdition } from "@/lib/classics/text/store";
import "@/app/classics/classics.css";

export const metadata: Metadata = {
  title: "شجره‌نامه شاهنامه | شاهنامه‌سرا",
  description:
    "نقشهٔ تعاملی شجره‌نامه‌ها و پیوندهای خاندانی پهلوانان و شهریاران در شاهنامهٔ فردوسی.",
  alternates: { canonical: "/classics/works/shahnameh/lineage" },
};

export const dynamic = "force-dynamic";

type LineagePageProps = {
  searchParams: Promise<{ character?: string }>;
};

export default async function ShahnamehLineagePage({
  searchParams,
}: LineagePageProps) {
  const work = getWorkBySlug("shahnameh");
  if (!work) notFound();

  const [lineages, characters, relationships, params, textEdition] =
    await Promise.all([
      readLineages().catch(() => []),
      readCharacters().catch(() => []),
      readRelationships().catch(() => []),
      searchParams,
      publicEdition("shahnameh"),
    ]);

  const approvedLineages = buildApprovedLineageTrees(
    lineages,
    characters,
    relationships,
  );

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="lineage"
      hasAuthorizedOriginalText={Boolean(textEdition)}
      breadcrumbsTail={[{ label: "شجره‌نامه" }]}
      preserveEncyclopediaStyles
    >
      <div className="work-hub-page">
        <IllustratedBanner art="/classics/artwork/sections/shahname-46.webp" title="شجره‌نامه شاهنامه">
            پیوندهای خاندانی پهلوانان و شهریاران شاهنامه را مرور کنید و با کلیک
            بر هر نام، به پروندهٔ شخصیت بروید.
        </IllustratedBanner>

        {approvedLineages.length > 0 ? (
          <div className="lineage-graph-frame">
            <ClassicsWorld>
              <div className="grid gap-10 py-2">
                {approvedLineages.map((lineage) => (
                  <LineageSection
                    key={lineage.id}
                    lineage={lineage}
                    currentCharacterId={params.character}
                  />
                ))}
              </div>
            </ClassicsWorld>
          </div>
        ) : (
          <EmptyState
            className="directory-empty"
            title="هنوز شجره‌نامه‌ای منتشر نشده است"
            description="پس از تأیید تبارنامه‌ها، نقشهٔ پیوندهای خاندانی شخصیت‌ها در این بخش نمایش داده می‌شود."
            actionLabel="مشاهده شخصیت‌های شاهنامه"
            actionHref={SHAHNAMEH_ROUTES.characters}
          />
        )}
      </div>
    </LiteraryWorkShell>
  );
}
