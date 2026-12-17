import { permanentRedirect } from "next/navigation";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";

export const dynamic = "force-dynamic";

export default function LegacyFerdowsiAboutRedirect() {
  permanentRedirect(SHAHNAMEH_ROUTES.sources);
}
