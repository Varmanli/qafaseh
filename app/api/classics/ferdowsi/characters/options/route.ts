import { getCharacterOptions } from "@/lib/classics/ferdowsi/character-relations";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const characters = await readCharacters();

  return Response.json({ characters: getCharacterOptions(characters) });
}
