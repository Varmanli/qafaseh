import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { readLineages } from "@/lib/classics/ferdowsi/lineage-store";
import { readStories } from "@/lib/classics/ferdowsi/story-store";

export interface ShahnamehLiveStoryPreview {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  shortDescription: string;
  coverImage: string;
  sectionCount: number;
}

export interface ShahnamehLiveCharacterPreview {
  id: string;
  slug: string;
  name: string;
  title: string;
  role: string;
  dynasty: string;
  portraitImage: string;
}

export interface ShahnamehLiveSummary {
  isConnected: boolean;
  storyCount: number;
  characterCount: number;
  lineageCount: number;
  featuredStories: ShahnamehLiveStoryPreview[];
  featuredCharacters: ShahnamehLiveCharacterPreview[];
  approvedLineageTitles: string[];
}

/**
 * Safely reads live data from the existing Shahnameh (شاهنامه‌سرا) stores
 * so /classics/works/shahnameh and /classics/authors/ferdowsi reuse the real
 * encyclopedia data without duplicating tables or breaking if DB is offline.
 */
export async function getShahnamehLiveSummary(): Promise<ShahnamehLiveSummary> {
  try {
    const [stories, characters, lineages] = await Promise.all([
      readStories().catch(() => []),
      readCharacters().catch(() => []),
      readLineages().catch(() => []),
    ]);

    const approvedLineages = lineages.filter((lineage) => lineage.isApproved);

    return {
      isConnected: true,
      storyCount: stories.length,
      characterCount: characters.length,
      lineageCount: approvedLineages.length || lineages.length,
      featuredStories: stories.slice(0, 6).map((story) => ({
        id: story.id,
        slug: story.slug,
        title: story.title,
        subtitle: story.subtitle,
        shortDescription: story.shortDescription || "",
        coverImage: story.coverImage,
        sectionCount: story.sections?.length ?? 0,
      })),
      featuredCharacters: characters.slice(0, 8).map((character) => ({
        id: character.id,
        slug: character.slug,
        name: character.name,
        title: character.title,
        role: character.role,
        dynasty: character.dynasty,
        portraitImage: character.portraitImage,
      })),
      approvedLineageTitles: (approvedLineages.length
        ? approvedLineages
        : lineages
      )
        .slice(0, 6)
        .map((item) => item.title),
    };
  } catch {
    return {
      isConnected: false,
      storyCount: 0,
      characterCount: 0,
      lineageCount: 0,
      featuredStories: [],
      featuredCharacters: [],
      approvedLineageTitles: [],
    };
  }
}
