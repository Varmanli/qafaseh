import {
  getCachedSitemapIndexEntries,
  renderSitemapIndexXml,
} from "@/lib/seo/sitemap-service";
import { getSiteOrigin } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const entries = await getCachedSitemapIndexEntries();
    const xml = renderSitemapIndexXml(entries);
    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.warn("Sitemap index unavailable; falling back to pages sitemap.", error);
    const origin = getSiteOrigin();
    const xml = renderSitemapIndexXml([{ loc: `${origin}/sitemaps/pages.xml` }]);
    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }
}
