import "server-only";
import { cache } from "react";
import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { SiteSetting } from "@/db/schema";
import { RequestError } from "@/lib/api/request";
import { HOME_REGIONS, homeRegionInputSchema, type HomeCustomization, type SavedHomeRegion } from "./home-customization";
import type { z } from "zod";

const prefix = "classics.home.";
const empty: SavedHomeRegion = { values: {}, hidden: false, revision: null };
function parseRegion(region: string, value: string | null): SavedHomeRegion {
  if (!value) return { ...empty };
  const parsed = homeRegionInputSchema.parse({ region, ...JSON.parse(value) });
  return { values: parsed.values, hidden: parsed.hidden, revision: parsed.revision };
}
export const getHomeCustomization = cache(async (): Promise<HomeCustomization> => {
  const rows = await db.select().from(SiteSetting).where(inArray(SiteSetting.key,Object.keys(HOME_REGIONS).map(key=>prefix+key)));
  return Object.fromEntries(rows.map(row=>[row.key.slice(prefix.length),parseRegion(row.key.slice(prefix.length),row.value)]));
});
export async function saveHomeRegion(input: z.infer<typeof homeRegionInputSchema>) {
  const key = prefix + input.region;
  return db.transaction(async tx => {
    await tx.insert(SiteSetting).values({ key, value: JSON.stringify(empty) }).onConflictDoNothing();
    const [row] = await tx.select().from(SiteSetting).where(eq(SiteSetting.key,key)).for("update");
    const current = parseRegion(input.region,row.value);
    if (current.revision !== input.revision) throw new RequestError("این بخش در جای دیگری تغییر کرده؛ صفحه را تازه کنید و دوباره تلاش کنید.",409);
    const saved: SavedHomeRegion = { values: input.values, hidden: input.hidden, revision: randomUUID() };
    await tx.update(SiteSetting).set({ value: JSON.stringify(saved), updatedAt: new Date() }).where(eq(SiteSetting.key,key));
    return saved;
  });
}
