import { notFound, permanentRedirect } from "next/navigation";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";

export const dynamic = "force-dynamic";

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function LegacyFerdowsiCharacterRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const characters = await readCharacters();
  const decoded = safeDecode(slug);
  const character =
    characters.find((item) => item.slug === decoded) ??
    characters.find((item) => item.slug === slug) ??
    characters.find((item) => item.id === decoded) ??
    characters.find((item) => item.id === slug) ??
    null;

  if (!character) {
    notFound();
  }

  permanentRedirect(SHAHNAMEH_ROUTES.character(character.slug));
}
