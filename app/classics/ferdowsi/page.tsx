import { CharactersSection } from "@/components/classics/ferdowsi/characters-section";
import { HeroSection } from "@/components/classics/ferdowsi/hero-section";
import { HomeHeroSlider } from "@/components/classics/ferdowsi/home-hero-slider";
import { SiteLayout } from "@/components/classics/ferdowsi/site-layout";
import { StoriesSection } from "@/components/classics/ferdowsi/stories-section";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { readActiveHomeHeroSlides } from "@/lib/classics/ferdowsi/home-hero-slides-store";
import { readSiteSettings } from "@/lib/classics/ferdowsi/site-settings-store";
import { readStories } from "@/lib/classics/ferdowsi/story-store";

export const dynamic = "force-dynamic";

function selectFeaturedItems<T extends { id: string }>(items: T[], selectedIds: string[]) {
  if (!selectedIds.length) return items;

  const itemsById = new Map(items.map((item) => [item.id, item]));
  const selectedItems = selectedIds
    .map((id) => itemsById.get(id))
    .filter((item): item is T => Boolean(item));

  return selectedItems.length ? selectedItems : items;
}

export default async function Home() {
  const [characters, stories, settings, heroSlides] = await Promise.all([
    readCharacters(),
    readStories(),
    readSiteSettings(),
    readActiveHomeHeroSlides(),
  ]);
  const featuredCharacters = selectFeaturedItems(
    characters,
    settings.homeCharacterIds,
  );
  const featuredStories = selectFeaturedItems(stories, settings.homeStoryIds);

  return (
    <SiteLayout>
      <main className="w-full">
        {heroSlides.length ? <HomeHeroSlider slides={heroSlides} /> : <HeroSection />}
      </main>

      <CharactersSection
        characters={featuredCharacters}
        limit={6}
        totalCount={characters.length}
        viewAllHref="/classics/ferdowsi/characters"
      />
      <StoriesSection stories={featuredStories} />
    </SiteLayout>
  );
}
