import { publicClassicsError } from "@/lib/classics/request";
import { readJsonBody, RequestError } from "@/lib/classics/request";
import { requireAdminRequest } from "@/lib/classics/ferdowsi/admin-auth";
import { readCharacters, assignLineageCharacters } from "@/lib/classics/ferdowsi/character-store";
import { createLineage, readLineages } from "@/lib/classics/ferdowsi/lineage-store";
import type { LineageInput } from "@/types/classics/ferdowsi/lineage";

export const dynamic = "force-dynamic";

function toLineageInput(payload: Record<string, unknown>): LineageInput {
  return {
    title: typeof payload.title === "string" ? payload.title.trim() : "",
    description:
      typeof payload.description === "string" ? payload.description.trim() : "",
    isApproved: Boolean(payload.isApproved),
    order:
      typeof payload.order === "number" && Number.isFinite(payload.order)
        ? payload.order
        : 0,
  };
}

function toCharacterIds(value: unknown) {
  return Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === "string"))]
    : [];
}

export async function GET(request: Request) {
  const authError = await requireAdminRequest(request);
  if (authError) return authError;

  const [lineages, characters] = await Promise.all([
    readLineages(),
    readCharacters(),
  ]);

  return Response.json({
    lineages: lineages.map((lineage) => ({
      ...lineage,
      characterIds: characters
        .filter((character) => character.lineageId === lineage.id)
        .map((character) => character.id),
    })),
  });
}

export async function POST(request: Request) {
  try {
    const authError = await requireAdminRequest(request);
    if (authError) return authError;

    const payload = await readJsonBody(request, 1_048_576);
    const input = toLineageInput(payload);
    const characterIds = toCharacterIds(payload.characterIds);
    const lineages = await readLineages();

    if (!input.title) {
      return Response.json(
        { message: "عنوان تبارنامه الزامی است." },
        { status: 400 },
      );
    }

    if (lineages.some((lineage) => lineage.title === input.title)) {
      return Response.json(
        { message: "تبارنامه‌ای با این عنوان قبلا ثبت شده است." },
        { status: 400 },
      );
    }

    const lineage = await createLineage(input);
    await assignLineageCharacters(lineage.id, characterIds);

    return Response.json({ lineage }, { status: 201 });
  } catch (error) {
    return Response.json(
      {
        message:
          publicClassicsError(error),
      },
      { status: error instanceof RequestError ? error.status : 500 },
    );
  }
}
