import { publicClassicsError } from "@/lib/classics/request";
import { readFormDataBody, RequestError } from "@/lib/classics/request";
import { saveUploadedImageAsset } from "@/lib/classics/ferdowsi/upload-parser";
import { requireAdminRequest } from "@/lib/classics/ferdowsi/admin-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const authError = await requireAdminRequest(request);
    if (authError) return authError;

    const formData = await readFormDataBody(request, 12*1024*1024);
    const image = formData.get("image");

    if (!(image instanceof File) || image.size === 0) {
      return Response.json(
        { message: "تصویر انتخاب نشده است." },
        { status: 400 },
      );
    }

    const uploaded = await saveUploadedImageAsset(image);

    return Response.json(
      { key: uploaded.key, url: uploaded.url },
      { status: 201 },
    );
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
