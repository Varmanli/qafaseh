import { readJsonBody, RequestError } from "@/lib/classics/request";
import { requireAdminRequest } from "@/lib/classics/ferdowsi/admin-auth";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import {
  deleteRelationship,
  updateRelationship,
} from "@/lib/classics/ferdowsi/relationship-store";
import type {
  RelationshipConfidence,
  RelationshipInput,
  RelationshipType,
} from "@/types/classics/ferdowsi/relationship";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const relationshipTypes = new Set<RelationshipType>([
  "parent_child",
  "spouse",
  "indirect_lineage",
  "ally",
  "other",
]);

const confidenceValues = new Set<RelationshipConfidence>([
  "confirmed",
  "inferred",
  "legendary",
]);

function toRelationshipInput(payload: Record<string, unknown>) {
  const type = relationshipTypes.has(payload.type as RelationshipType)
    ? (payload.type as RelationshipType)
    : "other";
  const confidence = confidenceValues.has(
    payload.confidence as RelationshipConfidence,
  )
    ? (payload.confidence as RelationshipConfidence)
    : undefined;

  return {
    sourceCharacterId:
      typeof payload.sourceCharacterId === "string"
        ? payload.sourceCharacterId
        : "",
    targetCharacterId:
      typeof payload.targetCharacterId === "string"
        ? payload.targetCharacterId
        : "",
    type,
    label: typeof payload.label === "string" ? payload.label.trim() : undefined,
    description:
      typeof payload.description === "string"
        ? payload.description.trim()
        : undefined,
    confidence,
    order:
      typeof payload.order === "number" && Number.isFinite(payload.order)
        ? payload.order
        : 0,
  };
}

async function validateRelationship(input: RelationshipInput) {
  if (!input.sourceCharacterId || !input.targetCharacterId) {
    return "انتخاب مبدا و مقصد رابطه الزامی است.";
  }

  if (input.sourceCharacterId === input.targetCharacterId) {
    return "مبدا و مقصد رابطه نمی‌توانند یک شخصیت باشند.";
  }

  const characters = await readCharacters();
  const characterIds = new Set(characters.map((character) => character.id));
  if (
    !characterIds.has(input.sourceCharacterId) ||
    !characterIds.has(input.targetCharacterId)
  ) {
    return "یکی از شخصیت‌های انتخاب‌شده وجود ندارد.";
  }

  return null;
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const authError = await requireAdminRequest(request);
    if (authError) return authError;

    const { id } = await context.params;
    const input = toRelationshipInput(await readJsonBody(request, 1_048_576));
    const error = await validateRelationship(input);
    if (error) {
      return Response.json({ message: error }, { status: 400 });
    }

    const relationship = await updateRelationship(id, input);
    if (!relationship) {
      return Response.json({ message: "رابطه پیدا نشد." }, { status: 404 });
    }

    return Response.json({ relationship });
  } catch (error) {
    return Response.json(
      {
        message:
          error instanceof Error ? error.message : "خطای ناشناخته رخ داد.",
      },
      { status: error instanceof RequestError ? error.status : 500 },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const authError = await requireAdminRequest(request);
    if (authError) return authError;

    const { id } = await context.params;
    const deleted = await deleteRelationship(id);
    if (!deleted) {
      return Response.json({ message: "رابطه پیدا نشد." }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      {
        message:
          error instanceof Error ? error.message : "خطای ناشناخته رخ داد.",
      },
      { status: error instanceof RequestError ? error.status : 500 },
    );
  }
}
