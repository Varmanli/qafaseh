import { permanentRedirect } from "next/navigation";
import {
  appendQueryParams,
  SHAHNAMEH_ROUTES,
} from "@/lib/classics/catalog/capabilities";

export const dynamic = "force-dynamic";

export default async function LegacyFerdowsiSearchRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawType = Array.isArray(params.type) ? params.type[0] : params.type;
  const mappedParams: Record<string, string | string[] | undefined> = {
    q: params.q,
    ...(rawType === "characters" || rawType === "stories"
      ? { type: rawType }
      : {}),
  };
  permanentRedirect(
    appendQueryParams(SHAHNAMEH_ROUTES.search, mappedParams, ["q", "type"]),
  );
}
