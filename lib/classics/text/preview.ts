import { pool } from "@/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/roles";
import { publicEdition, authorizeDraftEdition, type Edition } from "./store";

/** Draft access is limited to authenticated admins on the isolated dev cluster. */
export async function readingEdition(slug: string, preview?: string): Promise<Edition | null> {
  if (!preview) return publicEdition(slug);
  if (!/^[a-zA-Z0-9:_-]{1,200}$/.test(preview) || !/^[a-z0-9-]{1,160}$/.test(slug)) return null;
  const target = new URL(process.env.DATABASE_URL!);
  if (process.env.NODE_ENV !== "development" || process.env.CLASSICS_TEXT_PREVIEW !== "true" ||
    target.hostname !== "127.0.0.1" || target.port !== "15439" || target.pathname !== "/qafaseh_classics_integration") return null;
  if (!isAdmin(await getCurrentUser())) return null;
  const edition = (await pool.query<Edition>("SELECT e.* FROM classics.work_editions e JOIN classics.literary_works w ON w.id=e.work_id WHERE w.slug=$1 AND e.id=$2", [slug, preview])).rows[0] ?? null;
  return edition ? authorizeDraftEdition(edition) : null;
}
