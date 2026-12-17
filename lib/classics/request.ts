import { readJsonBody as readHostJsonBody, RequestError } from "@/lib/api/request";

export { RequestError, readFormDataBody } from "@/lib/api/request";

export async function readJsonBody(request: Request, maxBytes?: number): Promise<Record<string, unknown>> {
  const payload = await readHostJsonBody(request, maxBytes);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new RequestError("درخواست باید یک شیء JSON باشد", 400);
  }
  return payload as Record<string, unknown>;
}

/** Driver/storage errors can contain SQL, parameters or infrastructure details. */
export function publicClassicsError(error: unknown): string {
  if (error instanceof RequestError && error.status < 500) return error.message;
  console.error("[classics] operation failed", { code: typeof error === "object" && error && "code" in error ? String(error.code).slice(0, 32) : "INTERNAL_ERROR" });
  return "انجام درخواست ممکن نشد؛ لطفاً دوباره تلاش کنید.";
}
