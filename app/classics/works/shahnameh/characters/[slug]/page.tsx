import type { Metadata } from "next";
import { headers } from "next/headers";
import { after } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EditorialMediaImage } from "@/components/classics/EditorialMediaImage";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import { JsonLd } from "@/components/classics/ferdowsi/json-ld";
import { getWorkBySlug } from "@/lib/classics/catalog";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { recordPageView } from "@/lib/classics/ferdowsi/analytics-store";
import { getFamilyRelations } from "@/lib/classics/ferdowsi/character-relations";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  absoluteUrl,
  buildDescription,
} from "@/lib/classics/ferdowsi/seo";
import { readStories } from "@/lib/classics/ferdowsi/story-store";
import { publicEdition } from "@/lib/classics/text/store";

type CharacterPageProps = {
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

async function getCharacter(slug: string) {
  const characters = await readCharacters().catch(() => []);
  const decodedSlug = safeDecode(slug);

  return (
    characters.find((character) => character.slug === decodedSlug) ??
    characters.find((character) => character.slug === slug) ??
    characters.find((character) => character.id === decodedSlug) ??
    characters.find((character) => character.id === slug) ??
    null
  );
}

export async function generateMetadata({
  params,
}: CharacterPageProps): Promise<Metadata> {
  const { slug } = await params;
  const character = await getCharacter(slug);

  if (!character) {
    return {
      title: "شخصیت پیدا نشد | شاهنامه‌سرا",
      robots: { index: false, follow: false },
    };
  }

  const description = buildDescription(
    character.shortDescription,
    character.title,
    `${character.name} از ناموران شاهنامه فردوسی`,
  );
  const canonicalPath = SHAHNAMEH_ROUTES.character(character.slug);
  const ogImage =
    character.portraitImage || character.sceneImage || DEFAULT_OG_IMAGE;

  return {
    title: `${character.name} — شخصیت‌های شاهنامه | قفسه کهن`,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "profile",
      title: character.name,
      description,
      url: absoluteUrl(canonicalPath),
      siteName: SITE_NAME,
      locale: "fa_IR",
      images: [{ url: ogImage, alt: character.name }],
    },
  };
}

export default async function ShahnamehCharacterDetailPage({
  params,
}: CharacterPageProps) {
  const work = getWorkBySlug("shahnameh");
  if (!work) notFound();

  const { slug } = await params;
  const [characters, stories, textEdition] = await Promise.all([
    readCharacters().catch(() => []),
    readStories().catch(() => []),
    publicEdition("shahnameh"),
  ]);

  const decodedSlug = safeDecode(slug);
  const character =
    characters.find((item) => item.slug === decodedSlug) ??
    characters.find((item) => item.slug === slug) ??
    characters.find((item) => item.id === decodedSlug) ??
    characters.find((item) => item.id === slug) ??
    null;

  if (!character) notFound();

  const requestHeaders = await headers();
  after(() => {
    void recordPageView({
      headersList: requestHeaders,
      targetId: character.id,
      targetType: "character",
    }).catch(() => {});
  });

  const family = getFamilyRelations(character, characters);
  const relatedStories = stories.filter((story) =>
    story.characters.some(
      (reference) =>
        reference.slug === character.slug || reference.name === character.name,
    ),
  );
  const relatedCharacters = characters
    .filter(
      (item) =>
        item.id !== character.id &&
        ((character.dynasty && item.dynasty === character.dynasty) ||
          (character.lineageId && item.lineageId === character.lineageId)),
    )
    .slice(0, 4);

  const facts: Array<{ label: string; value: string }> = [
    { label: "نقش", value: character.role },
    { label: "دودمان", value: character.dynasty },
    { label: "ملیت", value: character.nationality },
    { label: "معنای نام", value: character.nameMeaning },
    {
      label: "القاب",
      value: character.epithets.length ? character.epithets.join("، ") : "",
    },
    {
      label: "دشمنان",
      value: character.enemies.length ? character.enemies.join("، ") : "",
    },
  ].filter((item) => Boolean(item.value?.trim()));

  const hasFamilyLinks = Boolean(
    family.father ||
      family.mother ||
      family.spouses.length ||
      family.children.length ||
      family.siblings.length ||
      character.father ||
      character.mother,
  );

  const canonicalPath = SHAHNAMEH_ROUTES.character(character.slug);
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: character.name,
    description: buildDescription(character.shortDescription, character.title),
    url: absoluteUrl(canonicalPath),
    inLanguage: "fa-IR",
  };

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="characters"
      hasAuthorizedOriginalText={Boolean(textEdition)}
      breadcrumbsTail={[
        { label: "شخصیت‌ها", href: SHAHNAMEH_ROUTES.characters },
        { label: character.name },
      ]}
    >
      <JsonLd data={personJsonLd} />

      <div className="character-profile-page">
        {/* Two-column editorial introduction (stacked on mobile) */}
        <section className="character-profile-hero">
          <div className="character-profile-portrait">
            <EditorialMediaImage
              src={character.portraitImage || character.sceneImage}
              alt={character.name}
              label={character.name}
              variant="character"
            />
          </div>

          <div className="character-profile-info">
            <h1>{character.name}</h1>
            {character.title ? (
              <p className="character-profile-title">{character.title}</p>
            ) : null}

            {character.shortDescription ? (
              <div
                className="character-intro-text"
                dangerouslySetInnerHTML={{
                  __html: character.shortDescription,
                }}
              />
            ) : null}

            {facts.length > 0 ? (
              <dl className="character-facts-list">
                {facts.map((fact) => (
                  <div key={fact.label} className="character-fact-row">
                    <dt>{fact.label}:</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <div className="work-hub-actions">
              <Link
                href={`${SHAHNAMEH_ROUTES.lineage}?character=${encodeURIComponent(character.id)}`}
                className="home-button home-secondary"
              >
                <span>نمایش در شجره‌نامه</span>
                <ArrowLeft size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Full biographical / narrative content when present */}
        {character.fullDescription?.trim() ? (
          <section className="character-section" aria-labelledby="char-bio">
            <h2 id="char-bio">سرگذشت و جایگاه در شاهنامه</h2>
            <div
              className="story-article-body"
              style={{ marginTop: 0 }}
              dangerouslySetInnerHTML={{ __html: character.fullDescription }}
            />
          </section>
        ) : null}

        {/* Achievements when present */}
        {character.achievements.length > 0 ? (
          <section
            className="character-section"
            aria-labelledby="char-achievements"
          >
            <h2 id="char-achievements">رویدادها و دستاوردها</h2>
            <ul className="editorial-structured-list">
              {character.achievements.map((item) => (
                <li key={item} className="editorial-structured-row">
                  <p style={{ marginTop: 0 }}>{item}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Quote when present */}
        {character.quote?.trim() ? (
          <blockquote
            className="story-article-quote"
            dangerouslySetInnerHTML={{ __html: character.quote }}
          />
        ) : null}

        {/* Family relationships when present */}
        {hasFamilyLinks ? (
          <section className="character-section" aria-labelledby="char-family">
            <h2 id="char-family">پیوندهای خاندانی</h2>
            <div className="character-family-grid">
              {family.father || character.father ? (
                <div className="character-family-group">
                  <h3>پدر</h3>
                  <div className="character-family-links">
                    {family.father ? (
                      <Link href={SHAHNAMEH_ROUTES.character(family.father.slug)}>
                        {family.father.name}
                      </Link>
                    ) : (
                      <span>{character.father}</span>
                    )}
                  </div>
                </div>
              ) : null}

              {family.mother || character.mother ? (
                <div className="character-family-group">
                  <h3>مادر</h3>
                  <div className="character-family-links">
                    {family.mother ? (
                      <Link href={SHAHNAMEH_ROUTES.character(family.mother.slug)}>
                        {family.mother.name}
                      </Link>
                    ) : (
                      <span>{character.mother}</span>
                    )}
                  </div>
                </div>
              ) : null}

              {family.children.length > 0 ? (
                <div className="character-family-group">
                  <h3>فرزندان</h3>
                  <div className="character-family-links">
                    {family.children.map((child) => (
                      <Link
                        key={child.id}
                        href={SHAHNAMEH_ROUTES.character(child.slug)}
                      >
                        {child.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              {family.spouses.length > 0 ? (
                <div className="character-family-group">
                  <h3>همسر</h3>
                  <div className="character-family-links">
                    {family.spouses.map((spouse) => (
                      <Link
                        key={spouse.id}
                        href={SHAHNAMEH_ROUTES.character(spouse.slug)}
                      >
                        {spouse.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              {family.siblings.length > 0 ? (
                <div className="character-family-group">
                  <h3>خواهر و برادر</h3>
                  <div className="character-family-links">
                    {family.siblings.map((sibling) => (
                      <Link
                        key={sibling.id}
                        href={SHAHNAMEH_ROUTES.character(sibling.slug)}
                      >
                        {sibling.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Related stories when present */}
        {relatedStories.length > 0 ? (
          <section className="character-section" aria-labelledby="char-stories">
            <h2 id="char-stories">داستان‌های مرتبط</h2>
            <div className="editorial-story-grid">
              {relatedStories.map((story) => (
                <Link
                  key={story.id}
                  href={SHAHNAMEH_ROUTES.story(story.slug)}
                  className="editorial-story-card"
                >
                  <div className="editorial-story-media">
                    <EditorialMediaImage
                      src={story.coverImage}
                      alt={story.title}
                      label={story.title}
                      variant="story"
                    />
                  </div>
                  <div className="editorial-story-body">
                    <h3>{story.title}</h3>
                    {story.subtitle ? (
                      <p className="editorial-story-subtitle">
                        {story.subtitle}
                      </p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Related characters when present */}
        {relatedCharacters.length > 0 ? (
          <section
            className="character-section"
            aria-labelledby="char-related"
          >
            <h2 id="char-related">دیگر شخصیت‌های هم‌دودمان</h2>
            <div className="editorial-character-grid">
              {relatedCharacters.map((rel) => (
                <Link
                  key={rel.id}
                  href={SHAHNAMEH_ROUTES.character(rel.slug)}
                  className="editorial-character-card"
                >
                  <div className="editorial-character-media">
                    <EditorialMediaImage
                      src={rel.portraitImage || rel.sceneImage}
                      alt={rel.name}
                      label={rel.name}
                      variant="character"
                    />
                  </div>
                  <div className="editorial-character-body">
                    <h3>{rel.name}</h3>
                    {rel.title || rel.role ? (
                      <p className="editorial-character-role">
                        {rel.title || rel.role}
                      </p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </LiteraryWorkShell>
  );
}
