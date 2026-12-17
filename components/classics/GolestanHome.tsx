import { GolestanHub } from "./GolestanHub";
import { ClassicalShell } from "./ClassicalShell";
import { GOLESTAN_READING_ORDER } from "@/lib/classics/golestan/sample";
import { getGolestanChapter } from "@/lib/classics/golestan/chapters";
import "@/app/classics/works/golestan/sample/golestan.css";

export function GolestanHome() {
  const items = GOLESTAN_READING_ORDER.map((story) => ({
    slug: story.slug,
    title: story.title,
    summary: story.summary,
    image: story.image,
    imageAlt: story.imageAlt,
    imageCaption: story.imageCaption,
    chapter: getGolestanChapter(story),
    label: story.source.title,
  }));
  return (
    <ClassicalShell activeCategorySlug="wisdom-ethics" directory>
      <GolestanHub items={items} />
    </ClassicalShell>
  );
}
