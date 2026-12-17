import type { MetadataRoute } from "next";

import { getSiteOrigin } from "@/lib/seo/site";
import { isClassicsPublicSitemapEnabled } from "@/lib/seo/sitemap-xml";

export default function robots(): MetadataRoute.Robots {
  const origin = getSiteOrigin();
  const sitemaps = [`${origin}/sitemap.xml`];
  if (isClassicsPublicSitemapEnabled()) {
    sitemaps.push(`${origin}/classics/sitemap.xml`);
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api",
          "/account",
          "/dashboard",
          "/settings",
          "/wishlist",
          "/feed",
          "/reading",
          "/loans",
          "/books/add",
          "/books/edit",
          "/auth",
        ],
      },
    ],
    sitemap: sitemaps.length === 1 ? sitemaps[0] : sitemaps,
    host: origin,
  };
}
