import { countArticleWords, prepareArticleContent } from "@/lib/blog/article-content";
import { slugify } from "@/lib/book/slug";

export type SeoCheckSeverity = "error" | "warning";

export type SeoValidationIssue = {
  code: string;
  severity: SeoCheckSeverity;
  field: string;
  message: string;
};

export type BookSummarySectionFlags = {
  hasQuickSummary: boolean;
  hasCharactersGuide: boolean;
  hasFullStory: boolean;
  hasAnalysis: boolean;
  hasEndingAnalysis: boolean;
  hasSources: boolean;
  hasAudioSummary: boolean;
};

export type BlogPostSeoAuditResult = {
  readyToPublish: boolean;
  errors: SeoValidationIssue[];
  warnings: SeoValidationIssue[];
  wordCount: number;
  headingCount: number;
  internalLinksCount: number;
  generatedSlug: string;
  summarySections: BookSummarySectionFlags;
};

export type BlogPostSeoCheckInput = {
  title: string;
  excerpt: string;
  content: string;
  categoryId: string;
  bannerImage: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
  relatedBookIds?: string[];
  relatedAuthorIds?: string[];
  isBookSummary?: boolean;
};

export function detectBookSummarySections(
  headings: Array<{ text: string }>,
  html: string,
): BookSummarySectionFlags {
  const joinedHeadings = headings.map((h) => h.text).join(" | ");
  return {
    hasQuickSummary: /خلاصه\s*(سریع|کوتاه|در\s*[۱۲۱-۲]\s*دقیقه|یک\s*نگاه)/i.test(
      joinedHeadings,
    ),
    hasCharactersGuide: /شخصیت/i.test(joinedHeadings),
    hasFullStory: /(داستان\s*کامل|خلاصه\s*(کامل|داستان))/i.test(joinedHeadings),
    hasAnalysis: /تحلیل|درون[\u200c\s]?مایه|نقد/i.test(joinedHeadings),
    hasEndingAnalysis: /پایان/i.test(joinedHeadings),
    hasSources: /منابع|مأخذ|ترجمه/i.test(joinedHeadings),
    hasAudioSummary: /<audio[\s>]|خلاصه\s*صوتی/i.test(html),
  };
}

/**
 * Evaluates SEO readiness of a blog post before publication.
 * Errors represent blocking structural problems; warnings guide editorial quality
 * without blocking legitimate content.
 */
export function evaluateBlogPostSeo(
  input: BlogPostSeoCheckInput,
): BlogPostSeoAuditResult {
  const errors: SeoValidationIssue[] = [];
  const warnings: SeoValidationIssue[] = [];

  const title = input.title.trim();
  const excerpt = input.excerpt.trim();
  const seoTitle = input.seoTitle?.trim() || title;
  const seoDescription = input.seoDescription?.trim() || excerpt;
  const generatedSlug = slugify(title);

  const prepared = prepareArticleContent(input.content || "");
  const wordCount = countArticleWords(prepared.html);
  const h2Count = prepared.headings.filter((h) => h.level === 2).length;
  const hasBodyH1 = /<h1[\s>]/i.test(input.content || "");

  const internalLinks = [
    ...prepared.html.matchAll(/<a[^>]+href=["'](\/[^"']*|https?:\/\/qafasehman\.ir[^"']*)["']/gi),
  ];
  const imagesWithoutAlt = [
    ...prepared.html.matchAll(/<img\b(?![^>]*\balt=["'][^"']+["'])[^>]*>/gi),
  ];

  // Blocking checks
  if (!title || title.length < 6) {
    errors.push({
      code: "TITLE_TOO_SHORT",
      severity: "error",
      field: "title",
      message: "عنوان مقاله باید حداقل ۶ کاراکتر و توصیفی باشد.",
    });
  }
  if (!generatedSlug || generatedSlug.length < 2) {
    errors.push({
      code: "INVALID_SLUG",
      severity: "error",
      field: "title",
      message: "از عنوان فعلی نمی‌توان اسلاگ URL معتبر تولید کرد.",
    });
  }
  if (!input.categoryId?.trim()) {
    errors.push({
      code: "MISSING_CATEGORY",
      severity: "error",
      field: "categoryId",
      message: "انتخاب دسته‌بندی مجله برای ساختار و Breadcrumb الزامی است.",
    });
  }
  if (!input.bannerImage?.trim()) {
    errors.push({
      code: "MISSING_BANNER_IMAGE",
      severity: "error",
      field: "bannerImage",
      message: "تصویر شاخص مقاله برای نمایش در کارت‌ها و Open Graph الزامی است.",
    });
  }
  if (hasBodyH1) {
    errors.push({
      code: "BODY_CONTAINS_H1",
      severity: "error",
      field: "content",
      message: "در متن مقاله نباید از تگ H1 استفاده شود؛ برای تیترهای اصلی از H2 استفاده کنید.",
    });
  }
  if (input.canonicalUrl?.trim()) {
    try {
      const parsed = new URL(input.canonicalUrl.trim());
      if (!/^https?:$/i.test(parsed.protocol)) {
        errors.push({
          code: "INVALID_CANONICAL",
          severity: "error",
          field: "canonicalUrl",
          message: "نشانی Canonical باید یک URL معتبر HTTP/HTTPS باشد.",
        });
      }
    } catch {
      errors.push({
        code: "INVALID_CANONICAL",
        severity: "error",
        field: "canonicalUrl",
        message: "نشانی Canonical نامعتبر است.",
      });
    }
  }

  // Non-blocking editorial guidance warnings
  if (seoTitle.length > 65) {
    warnings.push({
      code: "SEO_TITLE_LONG",
      severity: "warning",
      field: "seoTitle",
      message: `عنوان سئو (${seoTitle.length} کاراکتر) ممکن است در نتایج گوگل بریده شود؛ پیشنهاد می‌شود زیر ۶۰ کاراکتر باشد.`,
    });
  }
  if (seoDescription.length < 70 || seoDescription.length > 165) {
    warnings.push({
      code: "SEO_DESCRIPTION_LENGTH",
      severity: "warning",
      field: "seoDescription",
      message: `طول توضیحات متا (${seoDescription.length} کاراکتر) خارج از بازه پیشنهادی ۷۰ تا ۱۶۰ کاراکتر است.`,
    });
  }
  if (wordCount > 400 && h2Count < 2) {
    warnings.push({
      code: "FEW_H2_HEADINGS",
      severity: "warning",
      field: "content",
      message: "برای خوانایی بهتر و ساخت فهرست مطالب قابل خزش، حداقل ۲ تیتر H2 اضافه کنید.",
    });
  }
  if (imagesWithoutAlt.length > 0) {
    warnings.push({
      code: "IMAGES_MISSING_ALT",
      severity: "warning",
      field: "content",
      message: `${imagesWithoutAlt.length} تصویر درون متن فاقد متن جایگزین (Alt Text) توصیفی است.`,
    });
  }
  if (
    internalLinks.length === 0 &&
    (input.relatedBookIds?.length ?? 0) === 0 &&
    (input.relatedAuthorIds?.length ?? 0) === 0
  ) {
    warnings.push({
      code: "NO_INTERNAL_LINKS",
      severity: "warning",
      field: "relatedBookIds",
      message: "مقاله هیچ لینک داخلی یا ارتباط ثبت‌شده‌ای با کتاب‌ها/نویسندگان قفسه ندارد.",
    });
  }

  const summarySections = detectBookSummarySections(prepared.headings, prepared.html);

  if (input.isBookSummary && !summarySections.hasQuickSummary) {
    warnings.push({
      code: "SUMMARY_MISSING_TLDR",
      severity: "warning",
      field: "content",
      message: "برای خلاصه کتاب، افزودن بخش «خلاصه سریع» در ابتدای مقاله توصیه می‌شود.",
    });
  }

  return {
    readyToPublish: errors.length === 0,
    errors,
    warnings,
    wordCount,
    headingCount: prepared.headings.length,
    internalLinksCount: internalLinks.length,
    generatedSlug,
    summarySections,
  };
}
