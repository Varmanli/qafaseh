import { assertAdminApi, requireAdmin } from "@/lib/admin/permissions";
import { isAllowedMutationOrigin } from "@/lib/api/request";
export async function isAdminAuthenticated() { await requireAdmin(); return true; }
export async function requireAdminRequest(request: Request) {
 if(process.env.CLASSICS_ENABLED!=="true") return Response.json({message:"یافت نشد"},{status:404});
 if (!isAllowedMutationOrigin(request)) return Response.json({message:"درخواست مجاز نیست"},{status:403});
 const gate = await assertAdminApi();
 if ("error" in gate) return gate.error;
 return null;
}
