import { revalidatePath } from "next/cache";
import { assertAdminApi } from "@/lib/admin/permissions";
import { apiError, apiSuccess } from "@/lib/api/response";
import { readJsonBody, RequestError } from "@/lib/api/request";
import { homeRegionInputSchema } from "@/lib/classics/home-customization";
import { saveHomeRegion } from "@/lib/classics/home-customization-service";

export const runtime = "nodejs";
export async function PUT(request: Request) {
  const gate = await assertAdminApi();
  if ("error" in gate) return gate.error;
  try {
    const parsed = homeRegionInputSchema.safeParse(await readJsonBody(request, 262144));
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message || "ورودی نامعتبر است",422);
    const saved = await saveHomeRegion(parsed.data);
    revalidatePath("/classics", "layout");
    return apiSuccess({ saved });
  } catch (error) {
    if (error instanceof RequestError) return apiError(error.message,error.status);
    console.error("[classics] homepage customization save failed");
    return apiError("ذخیره انجام نشد؛ دوباره تلاش کنید",500);
  }
}
