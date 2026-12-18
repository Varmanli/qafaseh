import { notFound } from "next/navigation";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { GolestanReader } from "@/components/classics/GolestanReader";
import {
  getGolestanSampleStory,
  GOLESTAN_READING_ORDER,
} from "@/lib/classics/golestan/sample";
import { getGolestanChapter } from "@/lib/classics/golestan/chapters";
import { isGolestanReaderAvailable, loadGolestanLocalEditorial } from "@/lib/classics/golestan/local-editorial";
import "@/components/classics/illustrated.css";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ story: string }> };
export async function generateMetadata({ params }: Props) {
  const item = getGolestanSampleStory((await params).story);
  return {
    title: (item ? item.title + " | " : "") + "گلستان سعدی | قفسه کهن",
    robots: { index: false, follow: false },
  };
}

export default async function GolestanSampleStoryPage({ params }: Props) {
  if (!(await isGolestanReaderAvailable())) notFound();
  const sample = getGolestanSampleStory((await params).story);
  if (!sample) notFound();
  const story = await loadGolestanLocalEditorial(sample);
  const items = GOLESTAN_READING_ORDER.map((item) => ({
    slug: item.slug,
    title: item.title,
    chapter: getGolestanChapter(item),
    label: item.source.title,
  }));
  return (
    <ClassicalShell activeCategorySlug="wisdom-ethics" directory>
      <GolestanReader key={story.slug} story={story} items={items} publicEdition={process.env.NODE_ENV === "production"} />
    </ClassicalShell>
  );
}
