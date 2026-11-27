import { buildApprovedLineageTrees } from "@/lib/classics/ferdowsi/character-relations";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { readLineages } from "@/lib/classics/ferdowsi/lineage-store";
import { readRelationships } from "@/lib/classics/ferdowsi/relationship-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const [lineages, characters, relationships] = await Promise.all([
    readLineages(),
    readCharacters(),
    readRelationships(),
  ]);

  return Response.json({
    lineages: buildApprovedLineageTrees(lineages, characters, relationships),
  });
}
