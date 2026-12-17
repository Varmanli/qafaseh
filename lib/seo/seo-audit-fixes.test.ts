import assert from "node:assert/strict";
import test from "node:test";

import { prepareArticleContent } from "@/lib/blog/article-content";
import { evaluateBlogPostSeo } from "@/lib/blog/seo-validation";
import { slugify } from "@/lib/book/slug";
import { referenceInputWithoutIranKetabSeoTitle } from "@/lib/importers/iranketab/reference-profile-input";
import { normalizeCanonicalPath, toAbsoluteUrl } from "@/lib/seo/site";
import {
  renderSitemapIndexXml,
  renderUrlSetXml,
} from "@/lib/seo/sitemap-xml";
import {
  buildBlogPostingJsonLd,
  buildOrganizationJsonLd,
  buildPersonJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo/structured-data";

test("normalizeCanonicalPath removes trailing slashes and hash fragments", () => {
  assert.equal(normalizeCanonicalPath("/"), "/");
  assert.equal(normalizeCanonicalPath("/blog/"), "/blog");
  assert.equal(normalizeCanonicalPath("/blog/post#section-1"), "/blog/post");
  assert.equal(
    normalizeCanonicalPath("https://qafasehman.ir/books/?page=2#top"),
    "https://qafasehman.ir/books?page=2",
  );
  assert.equal(
    toAbsoluteUrl("/blog/"),
    `${toAbsoluteUrl("/").replace(/\/$/, "")}/blog`,
  );
});

test("slugify decodes percent-encoded Persian strings instead of producing hex garbage", () => {
  const encoded = encodeURIComponent("عرفانه محبی جهرمی");
  assert.equal(slugify(encoded), "عرفانه-محبی-جهرمی");
  assert.equal(slugify("38951-" + encoded), "38951-عرفانه-محبی-جهرمی");
});

test("referenceInputWithoutIranKetabSeoTitle strips scraped bookstore boilerplate", () => {
  const cleaned = referenceInputWithoutIranKetabSeoTitle({
    seoTitle: "خرید کتاب های کیت پین | ایران کتاب",
    seoDescription: "معرفی و خرید کتاب های کیت پین",
    description: "نویسنده و پژوهشگر",
  } as Parameters<typeof referenceInputWithoutIranKetabSeoTitle>[0]);

  assert.equal("seoTitle" in cleaned, false);
  assert.equal(cleaned.seoDescription, undefined);
  assert.equal(cleaned.description, "نویسنده و پژوهشگر");
});

test("prepareArticleContent assigns IDs to headings and counts words", () => {
  const result = prepareArticleContent(
    '<h2 dir="rtl">خلاصه سریع</h2><p>یک دو سه چهار پنج</p><h3>شخصیت‌ها</h3>',
  );
  assert.equal(result.headings.length, 2);
  assert.equal(result.headings[0]?.level, 2);
  assert.match(result.html, /<h2[^>]*id="section-/);
  assert.match(result.html, /<h3[^>]*id="section-/);
  assert.ok(result.wordCount >= 7);
});

test("sitemap XML renderers output valid sitemapindex and urlset with XML escaping", () => {
  const indexXml = renderSitemapIndexXml([
    { loc: "https://qafasehman.ir/sitemaps/blog.xml", lastModified: new Date("2026-01-01T00:00:00.000Z") },
  ]);
  assert.match(indexXml, /<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(indexXml, /<loc>https:\/\/qafasehman\.ir\/sitemaps\/blog\.xml<\/loc>/);

  const urlsetXml = renderUrlSetXml([
    { url: "https://qafasehman.ir/books?a=1&b=2", priority: 0.8 },
  ]);
  assert.match(urlsetXml, /https:\/\/qafasehman\.ir\/books\?a=1&amp;b=2/);
});

test("structured data builders emit complete Organization, WebSite, Person, and BlogPosting schemas", () => {
  const org = buildOrganizationJsonLd({ siteName: "قفسه" });
  assert.equal(org["@type"], "Organization");
  const webSite = buildWebSiteJsonLd({ siteName: "قفسه" });
  assert.equal(webSite["@type"], "WebSite");
  assert.equal(webSite.potentialAction["@type"], "SearchAction");

  const person = buildPersonJsonLd({
    name: "گابریل گارسیا مارکز",
    url: "https://qafasehman.ir/authors/gabryl-garsya-markz",
    jobTitle: "نویسنده",
  });
  assert.equal(person["@type"], "Person");

  const post = buildBlogPostingJsonLd({
    headline: "خلاصه کتاب صد سال تنهایی",
    datePublished: "2026-01-01T00:00:00.000Z",
    dateModified: "2026-01-02T00:00:00.000Z",
    canonicalUrl: "https://qafasehman.ir/blog/test",
    wordCount: 3200,
  });
  assert.equal(post["@type"], "BlogPosting");
  assert.equal(post.publisher["@type"], "Organization");
  assert.equal(post.wordCount, 3200);
});

test("evaluateBlogPostSeo flags body H1 as error and detects book summary sections", () => {
  const result = evaluateBlogPostSeo({
    title: "خلاصه کتاب صد سال تنهایی؛ داستان و تحلیل",
    excerpt: "خلاصه کامل و تحلیل کتاب صد سال تنهایی اثر گابریل گارسیا مارکز به همراه راهنمای شخصیت‌ها و بررسی پایان داستان.",
    content: "<h1>تیتر اشتباه</h1><h2>خلاصه سریع</h2><p>متن نمونه</p><h2>شخصیت‌های اصلی</h2><p>اورسولا</p>",
    categoryId: "cat-1",
    bannerImage: "https://qafaseh-prod.s3.ir-thr-at1.arvanstorage.ir/blog/cover.webp",
    isBookSummary: true,
  });

  assert.equal(result.readyToPublish, false);
  assert.ok(result.errors.some((e) => e.code === "BODY_CONTAINS_H1"));
  assert.equal(result.summarySections.hasQuickSummary, true);
  assert.equal(result.summarySections.hasCharactersGuide, true);
});
