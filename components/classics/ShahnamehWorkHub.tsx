import Link from "next/link";
import { ClassicalShell } from "./ClassicalShell";
import { IllustratedHub } from "./IllustratedHub";
import { getCurrentUser } from "@/lib/auth/session";
import { SHAHNAMEH_ROUTES as routes } from "@/lib/classics/catalog/capabilities";
import {
  editionSections,
  sectionHref,
  sectionReaderContent,
  type Edition,
} from "@/lib/classics/text/store";
import { ERA_STARTS, shahnamehGroups } from "@/lib/classics/text/shahnameh-sections";
const selected = ["manoochehr/sh2", "kamoos/sh15", "manoochehr/sh9", "siavosh/sh4", "aghaz/sh1"];
const arches = [
  ["دیباچه", "آغاز کتاب", "dibache"],
  ["پیشدادیان", "از کیومرث تا گرشاسپ", "pishdadian"],
  ["کیانیان", "از کیقباد تا همای", "kayanian"],
  ["تاریخی", "از داراب تا یزدگرد", "historical"],
];

export async function ShahnamehWorkHub({ textEdition }: { textEdition: Edition | null }) {
  const [sections, user] = await Promise.all([
    textEdition ? editionSections(textEdition) : [],
    getCurrentUser(),
  ]);
  const entries = shahnamehGroups(sections);
  const items = entries.map(({ section, chapter, title, label }) => {
    const { banner, bannerCaption, summary, narrative } = sectionReaderContent(section);
    const excerpt = (summary?.trim() || narrative.trim()).replace(/\s+/g, " ");
    return {
      slug: section.id,
      href: sectionHref("shahnameh", section.full_path),
      chapter,
      title,
      label,
      image: banner || "/classics/shahnameh-hero/epic.webp",
      imageAlt: bannerCaption || title,
      imageCaption: bannerCaption || "",
      summary: excerpt.length > 140 ? excerpt.slice(0, 140).replace(/\s+\S*$/, "") + "…" : excerpt,
    };
  });

  return (
    <ClassicalShell activeCategorySlug="epic-mythology" directory>
      <IllustratedHub
        work="shahnameh"
        items={items}
        id="shahnameh-contents"
        libraryKey={`classics-position:${user?.id ?? "guest"}:shahnameh:library:${textEdition?.id}`}
        title="شاهنامه‌سرا"
        description={
          <>
            شاهنامهٔ <Link href="/classics/authors/ferdowsi">حکیم ابوالقاسم فردوسی</Link>
            <br />
            با نگاره، روایت روان و شرح ابیات
          </>
        }
        featured={selected.map((path) =>
          entries.findIndex(({ section }) => section.full_path === "shahname/" + path),
        )}
        randomLabel="بخش تصادفی"
        selectedLabel="بخش‌های منتخب"
        links={
          <>
            {items.length > 0 && <Link href={routes.read}>فهرست کامل</Link>}
            <Link href={routes.stories}>روایت‌ها</Link>
            <Link href={routes.characters}>شخصیت‌ها</Link>
          </>
        }
        chapterTitle="دفترهای شاهنامه"
        group="دوره"
        chapters={[...ERA_STARTS.values()]}
        arches={arches.map(([name, subject, art], chapter) => ({
          name,
          subject,
          chapter,
          image: `/classics/artwork/shahnameh-chapters/${art}.webp`,
          unit: "بخش",
        }))}
        textSearch={routes.hub + "/text-search"}
        searchLabel="جست‌وجو در فهرست"
        placeholder="جست‌وجو در عنوان و چکیدهٔ بخش‌ها…"
        footer={
          <>
            <Link href={routes.dynasties}>دوره‌ها و پادشاهان</Link>
            <Link href={routes.lineage}>تبارنامه‌ها</Link>
            <Link href={routes.search}>جست‌وجو در شاهنامه‌سرا</Link>
            <Link href={routes.sources}>نسخه‌ها و منابع</Link>
          </>
        }
      />
    </ClassicalShell>
  );
}
