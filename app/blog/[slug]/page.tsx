import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, List } from "lucide-react";

import ArticleReadingExperience from "@/components/blog/ArticleReadingExperience";
import ArticleShare from "@/components/blog/ArticleShare";
import BlogCard from "@/components/blog/BlogCard";
import BlogContentRenderer from "@/components/blog/BlogContentRenderer";
import BlogCoverImage from "@/components/blog/BlogCoverImage";
import MagazineRelatedEntities from "@/components/blog/MagazineRelatedEntities";
import ReadingProgressBar from "@/components/blog/ReadingProgressBar";
import PublicShell from "@/components/PublicShell";

import { prepareArticleContent } from "@/lib/blog/article-content";
import {
  getMagazineRelatedEntities,
  getPublicBlogPostBySlug,
  getRelatedPublishedBlogPosts,
} from "@/lib/blog/service";

import { buildPageMetadata } from "@/lib/seo/metadata";
import { toAbsoluteUrl } from "@/lib/seo/site";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  serializeJsonLd,
} from "@/lib/seo/structured-data";
import { getSiteSettings } from "@/lib/settings/service";

export const dynamic = "force-dynamic";

/* ==========================================================================
   Metadata
   ========================================================================== */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const post = await getPublicBlogPostBySlug(decodeURIComponent(slug));

  if (!post) {
    return {
      title: "نوشته پیدا نشد | قفسه",
      robots: { index: false, follow: false },
    };
  }

  return buildPageMetadata({
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    path: post.canonicalUrl || `/blog/${encodeURIComponent(post.slug)}`,
    image: post.ogImage || post.bannerImage,
    type: "article",
    article: {
      publishedTime: post.publishedAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: post.authorName ? [post.authorName] : undefined,
      section: post.categoryName || undefined,
    },
  });
}

/* ==========================================================================
   Page
   ========================================================================== */

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const post = await getPublicBlogPostBySlug(decodeURIComponent(slug));

  if (!post) {
    notFound();
  }

  const [relatedPosts, relatedEntities, settings] = await Promise.all([
    getRelatedPublishedBlogPosts(post),
    getMagazineRelatedEntities(post),
    getSiteSettings(),
  ]);

  const preparedContent = prepareArticleContent(post.content);
  const tocHeadings = preparedContent.headings.filter((h) => h.level === 2);

  const articlePath = `/blog/${encodeURIComponent(post.slug)}`;
  const canonicalUrl = post.canonicalUrl || toAbsoluteUrl(articlePath);
  const articleImage = post.ogImage || post.bannerImage || undefined;

  const showUpdatedAt =
    post.updatedAt.getTime() - post.publishedAt.getTime() > 24 * 60 * 60 * 1000;

  const hasRelatedEntities =
    relatedEntities.books.length > 0 ||
    relatedEntities.authors.length > 0 ||
    relatedEntities.genres.length > 0;

  /* --------------------------------------------------------------------------
     Structured data
     -------------------------------------------------------------------------- */

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    {
      name: "قفسه",
      url: toAbsoluteUrl("/"),
    },
    {
      name: "مجله قفسه",
      url: toAbsoluteUrl("/blog"),
    },
    ...(post.categoryName && post.categorySlug
      ? [
          {
            name: post.categoryName,
            url: toAbsoluteUrl(
              `/blog/category/${encodeURIComponent(post.categorySlug)}`,
            ),
          },
        ]
      : []),
    {
      name: post.title,
      url: toAbsoluteUrl(articlePath),
    },
  ]);

  const articleJsonLd = buildBlogPostingJsonLd({
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    image: articleImage,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    articleSection: post.categoryName,
    authorName: post.authorName,
    canonicalUrl,
    wordCount: preparedContent.wordCount,
    siteName: settings.siteName,
    publisherLogoUrl: settings.logoUrl,
  });

  return (
    <PublicShell>
      {/* Reading progress */}
      <ReadingProgressBar targetId="article-content-column" />

      <article
        dir="rtl"
        className="article-page mx-auto w-full max-w-7xl px-3 pb-24 sm:px-6"
      >
        {/* Structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(breadcrumbJsonLd),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(articleJsonLd),
          }}
        />

        <ArticleReadingExperience
          headings={preparedContent.headings}
          shareAction={
            <ArticleShare
              title={post.title}
              description={post.seoDescription || post.excerpt}
              canonicalUrl={canonicalUrl}
              coverImage={articleImage}
              category={post.categoryName}
              readingTime={post.readingTime}
            />
          }
        >
          {/* Breadcrumb */}
          <nav
            aria-label="مسیر صفحه"
            className="article-breadcrumb mb-6 mt-4 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted-foreground sm:text-xs"
          >
            <Link href="/" className="transition-colors hover:text-foreground">
              قفسه
            </Link>
            <ChevronLeft aria-hidden="true" className="h-3 w-3 opacity-40" />
            <Link
              href="/blog"
              className="transition-colors hover:text-foreground"
            >
              مجله
            </Link>
            {post.categoryName && post.categorySlug ? (
              <>
                <ChevronLeft
                  aria-hidden="true"
                  className="h-3 w-3 opacity-40"
                />
                <Link
                  href={`/blog/category/${encodeURIComponent(
                    post.categorySlug,
                  )}`}
                  className="font-bold text-foreground/80 transition-colors hover:text-primary"
                >
                  {post.categoryName}
                </Link>
              </>
            ) : null}
          </nav>

          {/* Article hero (single responsive H1, no duplicate mobile/desktop DOM) */}
          <header className="article-hero relative">
            <div
              data-magazine-hero-image
              className="article-hero-image relative aspect-[16/10] w-full overflow-hidden md:aspect-auto md:min-h-[560px] lg:min-h-[620px]"
            >
              <BlogCoverImage
                src={post.bannerImage}
                alt={post.title}
                sizes="(max-width: 768px) 100vw, (max-width: 1280px) 95vw, 1280px"
                priority
                className="article-hero-cover object-cover transition-transform duration-700"
              />

              {/* Cinematic depth */}
              <div
                aria-hidden="true"
                className="article-hero-overlay absolute inset-0 bg-gradient-to-t from-black/25 via-black/10 to-transparent md:from-black/90 md:via-black/40 md:to-black/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-3/4 bg-gradient-to-t from-black/45 to-transparent md:block"
              />
            </div>

            {/* Single semantic heading & metadata block: below image on mobile, overlay on md+ */}
            <div className="article-hero-content px-1 pt-5 md:absolute md:inset-x-0 md:bottom-0 md:p-8 lg:p-12">
              <div className="max-w-5xl">
                <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] font-bold text-muted-foreground md:mb-5 md:text-xs md:text-white/75">
                  {post.categoryName ? (
                    post.categorySlug ? (
                      <Link
                        href={`/blog/category/${encodeURIComponent(
                          post.categorySlug,
                        )}`}
                        className="text-primary transition-colors hover:text-primary/80 md:rounded-full md:border md:border-white/15 md:bg-black/25 md:px-3 md:py-1.5 md:text-white md:backdrop-blur-md md:hover:bg-white/15"
                      >
                        {post.categoryName}
                      </Link>
                    ) : (
                      <span className="text-primary md:rounded-full md:border md:border-white/15 md:bg-black/25 md:px-3 md:py-1.5 md:text-white md:backdrop-blur-md">
                        {post.categoryName}
                      </span>
                    )
                  ) : null}

                  {post.authorName ? (
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-1 w-1 rounded-full bg-current opacity-45"
                      />
                      <span>نویسنده: {post.authorName}</span>
                    </span>
                  ) : null}

                  <time
                    dateTime={post.publishedAt.toISOString()}
                    className="flex items-center gap-2"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1 w-1 rounded-full bg-current opacity-45"
                    />
                    {post.publishedAt.toLocaleDateString("fa-IR")}
                  </time>

                  {showUpdatedAt ? (
                    <time
                      dateTime={post.updatedAt.toISOString()}
                      className="flex items-center gap-2"
                    >
                      <span
                        aria-hidden="true"
                        className="h-1 w-1 rounded-full bg-current opacity-45"
                      />
                      به‌روزرسانی: {post.updatedAt.toLocaleDateString("fa-IR")}
                    </time>
                  ) : null}

                  {post.readingTime ? (
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-1 w-1 rounded-full bg-current opacity-45"
                      />
                      {post.readingTime.toLocaleString("fa-IR")} دقیقه مطالعه
                    </span>
                  ) : null}
                </div>

                <h1 className="max-w-5xl text-2xl font-black leading-[1.65] tracking-tight text-foreground sm:text-4xl sm:leading-[1.55] md:text-white lg:text-5xl lg:leading-[1.45]">
                  {post.title}
                </h1>

                {post.excerpt ? (
                  <p className="mt-3 max-w-3xl text-sm leading-8 text-muted-foreground sm:mt-5 sm:text-base md:text-white/75">
                    {post.excerpt}
                  </p>
                ) : null}
              </div>
            </div>
          </header>

          {/* Crawlable SSR Table of Contents with standard HTML anchor links */}
          {tocHeadings.length >= 2 ? (
            <nav
              aria-label="فهرست مطالب مقاله"
              className="mx-auto mt-8 max-w-3xl rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-5"
            >
              <details open>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-black text-foreground">
                  <span className="inline-flex items-center gap-2">
                    <List aria-hidden="true" className="size-4 text-primary" />
                    فهرست مطالب این نوشته
                  </span>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    {tocHeadings.length.toLocaleString("fa-IR")} بخش
                  </span>
                </summary>
                <ol className="mt-3.5 grid gap-1.5 border-t border-border/50 pt-3.5 text-sm sm:grid-cols-2">
                  {tocHeadings.map((heading, index) => (
                    <li key={heading.id}>
                      <a
                        href={`#${heading.id}`}
                        className="flex items-start gap-2 rounded-lg px-2 py-1 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-primary"
                      >
                        <span className="mt-0.5 text-[11px] font-bold text-primary/70">
                          {(index + 1).toLocaleString("fa-IR")}.
                        </span>
                        <span className="leading-6">{heading.text}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </details>
            </nav>
          ) : null}

          {/* Article body (single <main> landmark lives in PublicShell) */}
          <div className="article-reading-layout" dir="rtl">
            <div
              id="article-content-column"
              dir="rtl"
              className="article-content-column min-w-0"
            >
              <BlogContentRenderer content={preparedContent.html} />
            </div>
          </div>

          {/* Related content */}
          {hasRelatedEntities || relatedPosts.length > 0 ? (
            <div
              data-reading-extras
              className="mx-auto mt-16 max-w-6xl sm:mt-20"
            >
              {hasRelatedEntities ? (
                <section aria-labelledby="related-entities-heading">
                  <div className="mb-6">
                    <p className="text-[11px] font-bold text-primary">
                      بیشتر در قفسه
                    </p>
                    <h2
                      id="related-entities-heading"
                      className="mt-1.5 text-2xl font-black tracking-tight text-foreground sm:text-3xl"
                    >
                      مرتبط با این نوشته
                    </h2>
                  </div>
                  <MagazineRelatedEntities entities={relatedEntities} />
                </section>
              ) : null}

              {relatedPosts.length > 0 ? (
                <section
                  aria-labelledby="related-articles-heading"
                  className={hasRelatedEntities ? "mt-14 sm:mt-16" : undefined}
                >
                  <div className="mb-6">
                    <p className="text-[11px] font-bold text-primary">
                      ادامه خواندن
                    </p>
                    <h2
                      id="related-articles-heading"
                      className="mt-1.5 text-2xl font-black tracking-tight text-foreground sm:text-3xl"
                    >
                      مطالب مرتبط
                    </h2>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {relatedPosts.map((item) => (
                      <BlogCard key={item.id} post={item} />
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          ) : null}
        </ArticleReadingExperience>
      </article>
    </PublicShell>
  );
}
