import type {MetadataRoute} from "next";
import {db} from "@/db";
import {characters,stories,literaryWorlds} from "@/db/classics";
import {eq} from "drizzle-orm";
import {toAbsoluteUrl} from "@/lib/seo/site";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 if(process.env.CLASSICS_ENABLED!=="true"||process.env.CLASSICS_PUBLIC_INDEX!=="true")return [];
 const [worlds,people,narratives]=await Promise.all([db.select().from(literaryWorlds),db.select().from(characters),db.select().from(stories).where(eq(stories.status,"published"))]);
 return [...worlds.map(w=>({url:toAbsoluteUrl(`/classics/${w.slug}`)})),...people.map(c=>({url:toAbsoluteUrl(`/classics/ferdowsi/characters/${encodeURIComponent(c.slug)}`),lastModified:new Date(c.updatedAt)})),...narratives.map(s=>({url:toAbsoluteUrl(`/classics/ferdowsi/stories/${encodeURIComponent(s.slug)}`),lastModified:new Date(s.updatedAt)}))];
}
