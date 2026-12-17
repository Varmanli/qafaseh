import { notFound, permanentRedirect } from "next/navigation";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { readStories } from "@/lib/classics/ferdowsi/story-store";

export const dynamic = "force-dynamic";

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function LegacyFerdowsiStoryRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const stories = await readStories();
  const decoded = safeDecode(slug);
  const story =
    stories.find((item) => item.slug === decoded) ??
    stories.find((item) => item.slug === slug) ??
    stories.find((item) => item.id === decoded) ??
    null;

  if (!story) {
    notFound();
  }

  permanentRedirect(SHAHNAMEH_ROUTES.story(story.slug));
}
