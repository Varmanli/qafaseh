import { permanentRedirect } from "next/navigation";
import {
  appendQueryParams,
  SHAHNAMEH_ROUTES,
} from "@/lib/classics/catalog/capabilities";

export const dynamic = "force-dynamic";

export default async function LegacyFerdowsiLineageRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  permanentRedirect(
    appendQueryParams(SHAHNAMEH_ROUTES.lineage, params, ["character"]),
  );
}
