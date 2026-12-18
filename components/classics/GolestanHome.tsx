import { IllustratedHub } from "./IllustratedHub";
import { ClassicalShell } from "./ClassicalShell";
import { GOLESTAN_READING_ORDER } from "@/lib/classics/golestan/sample";
import Link from "next/link";
import { base } from "@/lib/classics/golestan/reading";
import { getGolestanChapter, GOLESTAN_CHAPTERS as chapters } from "@/lib/classics/golestan/chapters";

export function GolestanHome() {
  const items = GOLESTAN_READING_ORDER.map((story) => {
    const chapter = getGolestanChapter(story);
    return {
      slug: story.slug,
      href: base + "/" + story.slug,
      title: story.title,
      hideResumeTitle: story.slug === "hikayat-03",
      summary: story.summary,
      image: story.image,
      imageAlt: story.imageAlt,
      imageCaption: story.imageCaption,
      chapter,
      label:
        chapter > 0 && chapter < 9
          ? chapters[chapter].split(" در ")[0] + " · " + story.source.title
          : story.source.title,
    };
  });
  return (
    <ClassicalShell activeCategorySlug="wisdom-ethics" directory>
      <IllustratedHub
        items={items}
        id="golestan-index"
        libraryKey="golestan-reader-v1"
        title="گلستان سعدی"
        description={
          <>
            حکایت‌ها و حکمت‌های <Link href="/classics/authors/saadi">سعدی شیرازی</Link> در هشت باب،
            <br /> با نگاره، بازنویسی روان و شرح ابیات
          </>
        }
        work="golestan"
        featured={[0, 7, 57, 170, 215]}
        randomLabel="حکایت تصادفی"
        selectedLabel="حکایت‌های منتخب"
        links={
          <>
            <Link href={base + "/dibache"}>دیباچه</Link>
            <a href="#chapters">هشت باب</a>
            <Link href={items.at(-1)!.href}>خاتمه</Link>
          </>
        }
        chapterTitle="باب‌های گلستان"
        group="باب"
        chapters={chapters}
        arches={chapters.slice(1, 9).map((chapter, i) => {
          const [name, subject] = chapter.split(" در ");
          return {
            chapter: i + 1,
            name,
            subject,
            image: "/classics/artwork/golestan-chapters/quiet/bab-" + (i + 1) + ".webp",
            unit: i === 7 ? "حکمت" : "حکایت",
          };
        })}
        searchUrl={base + "/data"}
        searchLabel="جست‌وجو در گلستان"
        placeholder="جست‌وجوی حکایت، حکمت، شعر یا واژه…"
        footer={
          <>
            <Link href="/classics/works/golestan?profile=1">شناسنامه و منابع گلستان</Link>
            <span>
              رونویسی گنجور{process.env.NODE_ENV !== "production" && " · پیش‌نویس محلی برای بازبینی"}
            </span>
          </>
        }
      />
    </ClassicalShell>
  );
}
