import type { Metadata } from "next";
import { headers } from "next/headers";
import { after } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EditorialMediaImage } from "@/components/classics/EditorialMediaImage";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import { JsonLd } from "@/components/classics/ferdowsi/json-ld";
import { StoryRichText } from "@/components/classics/ferdowsi/story-rich-text";
import { getWorkBySlug } from "@/lib/classics/catalog";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { recordPageView } from "@/lib/classics/ferdowsi/analytics-store";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  absoluteUrl,
  buildDescription,
} from "@/lib/classics/ferdowsi/seo";
import { toStoryCharacterLinkData } from "@/lib/classics/ferdowsi/story-character-links";
import { readStories } from "@/lib/classics/ferdowsi/story-store";
import { publicEdition } from "@/lib/classics/text/store";

type StoryPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function getStory(slug: string) {
  const stories = await readStories().catch(() => []);
  const decodedSlug = safeDecode(slug);

  return (
    stories.find((story) => story.slug === decodedSlug) ??
    stories.find((story) => story.slug === slug) ??
    stories.find((story) => story.id === decodedSlug) ??
    null
  );
}

export async function generateMetadata({
  params,
}: StoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const story = await getStory(slug);

  if (!story) {
    return {
      title: "داستان پیدا نشد | شاهنامه‌سرا",
      robots: { index: false, follow: false },
    };
  }

  const description = buildDescription(story.shortDescription, story.subtitle);
  const canonicalPath = SHAHNAMEH_ROUTES.story(story.slug);
  const ogImage = story.coverImage || DEFAULT_OG_IMAGE;

  return {
    title: `${story.title} — داستان‌های شاهنامه | قفسه کهن`,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "article",
      title: story.title,
      description,
      url: absoluteUrl(canonicalPath),
      siteName: SITE_NAME,
      locale: "fa_IR",
      images: [{ url: ogImage, alt: story.title }],
    },
  };
}

export default async function ShahnamehStoryDetailPage({
  params,
}: StoryPageProps) {
  const work = getWorkBySlug("shahnameh");
  if (!work) notFound();

  const { slug } = await params;
  const [allStories, characters, textEdition] = await Promise.all([
    readStories().catch(() => []),
    readCharacters().catch(() => []),
    publicEdition("shahnameh"),
  ]);

  const decodedSlug = safeDecode(slug);
  const story =
    allStories.find((item) => item.slug === decodedSlug) ??
    allStories.find((item) => item.slug === slug) ??
    allStories.find((item) => item.id === decodedSlug) ??
    null;

  if (!story) notFound();

  const requestHeaders = await headers();
  after(() => {
    void recordPageView({
      headersList: requestHeaders,
      targetId: story.id,
      targetType: "story",
    }).catch(() => {});
  });

  const storyIndex = allStories.findIndex((item) => item.id === story.id);
  const previousStory = storyIndex > 0 ? allStories[storyIndex - 1] : undefined;
  const nextStory =
    storyIndex >= 0 && storyIndex < allStories.length - 1
      ? allStories[storyIndex + 1]
      : undefined;

  const characterLinks = toStoryCharacterLinkData(characters);
  const charactersBySlug = new Map(
    characters.map((character) => [character.slug, character]),
  );

  const canonicalPath = SHAHNAMEH_ROUTES.story(story.slug);
  const storyDescription = buildDescription(
    story.shortDescription,
    story.subtitle,
  );

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: story.title,
    description: storyDescription,
    inLanguage: "fa-IR",
    url: absoluteUrl(canonicalPath),
    mainEntityOfPage: absoluteUrl(canonicalPath),
    author: { "@type": "Person", name: "ابوالقاسم فردوسی" },
    publisher: { "@type": "Organization", name: SITE_NAME },
    isPartOf: { "@type": "CreativeWorkSeries", name: "شاهنامه فردوسی" },
  };

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="stories"
      hasAuthorizedOriginalText={Boolean(textEdition)}
      breadcrumbsTail={[
        { label: "داستان‌ها", href: SHAHNAMEH_ROUTES.stories },
        { label: story.title },
      ]}
    >
      <JsonLd data={articleJsonLd} />

      <article className="story-article-container">
        <header className="story-article-header">
          <p className="story-article-eyebrow">داستان‌های شاهنامه</p>
          <h1>{story.title}</h1>
          {story.subtitle ? (
            <p className="story-article-subtitle">{story.subtitle}</p>
          ) : null}

          {story.coverImage ? (
            <div className="story-article-media">
              <EditorialMediaImage
                src={story.coverImage}
                alt={story.title}
                label={story.title}
                variant="story"
              />
            </div>
          ) : null}

          <p className="story-article-note">
            این متن بازروایت تحریریه‌ای داستان بر پایهٔ شاهنامهٔ فردوسی است و
            جدا از متن اصلی منظومه نگهداری می‌شود.
            {textEdition ? (
              <>
                {" "}
                <Link
                  href={SHAHNAMEH_ROUTES.read}
                  className="font-bold text-[var(--kohan-gold)] underline underline-offset-4"
                >
                  مطالعهٔ متن اصلی
                </Link>
              </>
            ) : null}
          </p>
        </header>

        {/* Main reading column */}
        <div className="story-article-body">
          {story.shortDescription ? <p>{story.shortDescription}</p> : null}

          {story.content ? (
            <StoryRichText
              characters={characterLinks}
              html={story.content}
              className="mt-6 space-y-5"
            />
          ) : null}

          {story.sections.map((section) => (
            <section key={section.id} className="story-article-section">
              <h2>{section.title}</h2>
              {section.content ? (
                <StoryRichText
                  characters={characterLinks}
                  html={section.content}
                  className="space-y-4"
                />
              ) : null}
            </section>
          ))}

          {story.quote ? (
            <blockquote
              className="story-article-quote"
              dangerouslySetInnerHTML={{ __html: story.quote }}
            />
          ) : null}
        </div>

        {/* Related characters appearing in this story */}
        {story.characters.length > 0 ? (
          <section
            className="story-article-footer-section"
            aria-labelledby="story-characters-heading"
          >
            <h2 id="story-characters-heading">شخصیت‌های این داستان</h2>
            <div className="editorial-character-grid">
              {story.characters.map((ref) => {
                const full = charactersBySlug.get(ref.slug);
                return (
                  <Link
                    key={ref.slug}
                    href={SHAHNAMEH_ROUTES.character(ref.slug)}
                    className="editorial-character-card"
                  >
                    <div className="editorial-character-media">
                      <EditorialMediaImage
                        src={full?.portraitImage || full?.sceneImage}
                        alt={ref.name}
                        label={ref.name}
                        variant="character"
                      />
                    </div>
                    <div className="editorial-character-body">
                      <h3>{ref.name}</h3>
                      {full?.title || full?.role ? (
                        <p className="editorial-character-role">
                          {full.title || full.role}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Previous / Next & Return navigation */}
        <nav className="story-nav-links" aria-label="ناوبری داستان‌ها">
          {previousStory ? (
            <Link
              href={SHAHNAMEH_ROUTES.story(previousStory.slug)}
              className="story-nav-card"
            >
              <small>داستان پیشین</small>
              <strong>{previousStory.title}</strong>
            </Link>
          ) : (
            <Link href={SHAHNAMEH_ROUTES.stories} className="story-nav-card">
              <small>بازگشت</small>
              <strong>همه داستان‌های شاهنامه</strong>
            </Link>
          )}

          {nextStory ? (
            <Link
              href={SHAHNAMEH_ROUTES.story(nextStory.slug)}
              className="story-nav-card"
            >
              <small>داستان بعدی</small>
              <strong>{nextStory.title}</strong>
            </Link>
          ) : (
            <Link href={SHAHNAMEH_ROUTES.hub} className="story-nav-card">
              <small>بازگشت</small>
              <strong className="inline-flex items-center gap-1.5">
                <span>خانه شاهنامه‌سرا</span>
                <ArrowLeft size={14} aria-hidden="true" />
              </strong>
            </Link>
          )}
        </nav>
      </article>
    </LiteraryWorkShell>
  );
}
