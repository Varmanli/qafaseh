import { readJsonBody as readHostJsonBody, RequestError } from "@/lib/api/request";

export { RequestError, readFormDataBody } from "@/lib/api/request";

export async function readJsonBody(request: Request, maxBytes?: number): Promise<Record<string, unknown>> {
  const payload = await readHostJsonBody(request, maxBytes);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new RequestError("درخواست باید یک شیء JSON باشد", 400);
  }
  return payload as Record<string, unknown>;
}
