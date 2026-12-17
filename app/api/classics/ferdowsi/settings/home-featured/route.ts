import { publicClassicsError } from "@/lib/classics/request";
import { readJsonBody, RequestError } from "@/lib/classics/request";
import { readSiteSettings, writeSiteSettings } from "@/lib/classics/ferdowsi/site-settings-store";
import { requireAdminRequest } from "@/lib/classics/ferdowsi/admin-auth";
import type { SiteSettings } from "@/types/classics/ferdowsi/site-settings";

export const dynamic = "force-dynamic";

function toLimitedStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string").slice(0, 6)
    : [];
}

export async function GET() {
  const settings = await readSiteSettings();
  return Response.json({ settings });
}

export async function PUT(request: Request) {
  try {
    const authError = await requireAdminRequest(request);
    if (authError) return authError;

    const payload = (await readJsonBody(request, 1_048_576)) as Partial<SiteSettings>;
    const settings: SiteSettings = {
      homeCharacterIds: toLimitedStringArray(payload.homeCharacterIds),
      homeStoryIds: toLimitedStringArray(payload.homeStoryIds),
    };

    await writeSiteSettings(settings);

    return Response.json({ settings });
  } catch (error) {
    return Response.json(
      { message: publicClassicsError(error) },
      { status: error instanceof RequestError ? error.status : 500 },
    );
  }
}
