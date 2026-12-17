import { revalidatePath } from "next/cache";
import { assertAdminApi } from "@/lib/admin/permissions";
import { readJsonBody, RequestError } from "@/lib/api/request";
import { apiError, apiSuccess } from "@/lib/api/response";
import { sectionContentInput } from "@/lib/classics/text/section-content";
import { saveSectionContent } from "@/lib/classics/text/section-content-service";

export async function PUT(request: Request) {
  const gate = await assertAdminApi();
  if ("error" in gate) return gate.error;
  try {
    const parsed = sectionContentInput.safeParse(await readJsonBody(request, 2 * 1024 * 1024));
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? "ورودی نامعتبر است", 422);
    const saved = await saveSectionContent(parsed.data);
    revalidatePath("/classics/works", "layout");
    return apiSuccess({ saved });
  } catch (error) {
    if (error instanceof RequestError) return apiError(error.message, error.status);
    console.error("[classics] section content save failed");
    return apiError("ذخیره انجام نشد", 500);
  }
}
