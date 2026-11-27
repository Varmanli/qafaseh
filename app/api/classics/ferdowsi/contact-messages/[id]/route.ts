import { readJsonBody, RequestError } from "@/lib/classics/request";
import { requireAdminRequest } from "@/lib/classics/ferdowsi/admin-auth";
import {
  deleteContactMessage,
  updateContactMessage,
} from "@/lib/classics/ferdowsi/contact-message-store";
import type { ContactMessageStatus } from "@/types/classics/ferdowsi/contact-message";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const validStatuses = new Set<ContactMessageStatus>(["new", "read", "archived"]);

export async function PUT(request: Request, context: RouteContext) {
  try {
    const authError = await requireAdminRequest(request);
    if (authError) return authError;

    const { id } = await context.params;
    const payload = (await readJsonBody(request, 1_048_576)) as { status?: unknown };
    const status = payload.status;

    if (typeof status !== "string" || !validStatuses.has(status as ContactMessageStatus)) {
      return Response.json({ message: "وضعیت پیام معتبر نیست." }, { status: 400 });
    }

    const message = await updateContactMessage(id, {
      status: status as ContactMessageStatus,
    });

    if (!message) {
      return Response.json({ message: "پیام پیدا نشد." }, { status: 404 });
    }

    return Response.json({ message });
  } catch (error) {
    return Response.json(
      { message: "به‌روزرسانی پیام با خطا روبه‌رو شد." },
      { status: error instanceof RequestError ? error.status : 500 },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const authError = await requireAdminRequest(request);
    if (authError) return authError;

    const { id } = await context.params;
    const deleted = await deleteContactMessage(id);

    if (!deleted) {
      return Response.json({ message: "پیام پیدا نشد." }, { status: 404 });
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { message: "حذف پیام با خطا روبه‌رو شد." },
      { status: error instanceof RequestError ? error.status : 500 },
    );
  }
}
