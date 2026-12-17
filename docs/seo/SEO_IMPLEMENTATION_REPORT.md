# گزارش اجرای اصلاحات جامع سئوی «قفسه» (SEO Implementation Report)

- **دامنه هدف:** `https://qafasehman.ir`
- **محیط اجرا:** Local Workspace (هیچ تغییری در Production، دیتابیس اصلی یا URLهای منتشرشده اعمال نشده است)
- **اسناد همراه:**
  - استاندارد دائمی سئو: [SEO_STANDARDS.md](./SEO_STANDARDS.md)
  - چک‌لیست انتشار در Production: [SEO_DEPLOYMENT_CHECKLIST.md](./SEO_DEPLOYMENT_CHECKLIST.md)
  - ممیزی اولیه: [COMPREHENSIVE_SEO_AUDIT.md](./COMPREHENSIVE_SEO_AUDIT.md)

---

## ۱. خلاصه اصلاحات انجام‌شده به‌تفکیک فازها

### فاز ۱ — زیرساخت Technical SEO (Canonical، دامنه، HTML معنایی، Metadata، Structured Data)
1. **حذف Canonical سراسری اشتباه و تمرکزسازی تولید Canonical:**
   - `alternates: { canonical: "/" }` و `openGraph.url: "/"` از `app/layout.tsx` حذف شد تا صفحات فرزند بدون متادیتا به اشتباه به صفحه اصلی کنونیکال نشوند.
   - تابع متمرکز و تست‌پذیر `normalizeCanonicalPath` به `lib/seo/site.ts` اضافه شد.
   - برای `app/page.tsx`، `app/search/page.tsx` (`noindex, follow` + `canonical: /search`)، `app/explore/page.tsx`، `app/book/[id]/quotes/page.tsx` و `app/[username]/page.tsx` متادیتا و Canonical اختصاصی تعریف شد.
   - برای `app/books/page.tsx`، `app/blog/page.tsx` و `app/blog/category/[slug]/page.tsx` مدیریت پارامترهای جست‌وجو/فیلتر (`noIndex: true`) و صفحه‌بندی (`?page=2+`) پیاده‌سازی شد.
2. **استانداردسازی دامنه `www` → `non-www`:**
   - در `next.config.ts` ریدایرکت دائمی (`permanent: true`) برای هاست `www.qafasehman.ir` به `https://qafasehman.ir/:path*` اضافه شد (بدون ایجاد لوپ در `localhost`).
   - پیکربندی پیشنهادی ریدایرکت ۳۰۱ در لایه Nginx نیز در [SEO_DEPLOYMENT_CHECKLIST.md](./SEO_DEPLOYMENT_CHECKLIST.md) آماده شده است.
3. **اصلاح ساختار HTML معنایی و زوم موبایل:**
   - محدودیت `maximumScale: 1, userScalable: false` از `app/layout.tsx` حذف شد.
   - تگ‌های `<main>` تودرتو (۲ تا ۳ `<main>` در یک صفحه) در `app/blog/[slug]/page.tsx`، `app/blog/page.tsx`، `app/blog/category/[slug]/page.tsx`، `components/reference/ReferencePublicView.tsx`، `app/books/page.tsx`، `app/search/page.tsx`، `app/lists/page.tsx`، `app/authors/page.tsx`، `app/publishers/page.tsx`، `app/translators/page.tsx`، `app/contact/page.tsx`، `app/book/[id]/quotes/page.tsx`، `app/[username]/page.tsx`، `components/layout/PublicStaticPage.tsx`، `components/layout/StaticContentPage.tsx` و `components/profile/FollowListPage.tsx` حذف شدند تا فقط `<main>` واحد `PublicShell` باقی بماند.
4. **تکمیل سیستم Metadata و Structured Data (`lib/seo/metadata.ts` و `lib/seo/structured-data.ts`):**
   - پشتیبانی از `noIndex`/`robots` و فیلدهای OpenGraph اختصاصی مقاله (`publishedTime`, `modifiedTime`, `authors`, `section`) در `buildPageMetadata`.
   - پیاده‌سازی سازنده‌های استاندارد `buildOrganizationJsonLd`، `buildWebSiteJsonLd` (با `SearchAction`)، `buildPersonJsonLd`، `buildPublisherOrganizationJsonLd`، `buildCollectionPageJsonLd` و `buildBlogPostingJsonLd` (شامل `publisher`، `inLanguage: "fa-IR"` و `wordCount` واقعی).

### فاز ۲ — بازطراحی ساختار Sitemap Index و `robots.txt`
- فایل تک‌نقشه‌ای قدیمی `app/sitemap.ts` با معماری **Sitemap Index** جایگزین شد:
  - `app/sitemap.xml/route.ts` ← خروجی `<sitemapindex>` با حفظ کامل سازگاری با آدرس ثبت‌شده در Search Console.
  - `app/sitemaps/[name]/route.ts` ← تولید خودکار و کش‌شده زیرنقشه‌ها با سقف ۱۰٬۰۰۰ URL در هر فایل (`pages.xml`، `blog.xml`، `categories.xml`، `books-N.xml`، `authors-N.xml`، `translators-N.xml`، `publishers-N.xml`) و اتصال مشروط `/classics/sitemap.xml`.
  - `lib/seo/sitemap-xml.ts` و `lib/seo/sitemap-service.ts` ← استفاده از `lastmod` واقعی دیتابیس (حذف `new Date()` ساختگی)، حذف حلقه سنگین `ensureCatalogBookSlug` در زمان تولید نقشه سایت، و کشینگ `cachePublicData` + هدر `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`.
  - بدون حذف هیچ صفحه معتبر موجود از نقشه سایت.
- در `app/robots.ts` مسیرهای خصوصی (`/feed`, `/reading`, `/loans`, `/books/add`, `/books/edit`, `/auth`) به `disallow` اضافه شد و در صورت فعال‌سازی عمومی قفسه کهن، `/classics/sitemap.xml` نیز معرفی می‌شود.

### فاز ۳ — بهینه‌سازی کشینگ امن و عملکرد
- تمام کوئری‌های عمومی جدید و کلیدی مجله (`getRelatedPublishedBlogPosts`، `getMagazineRelatedEntities`، `getMagazineArticlesForBook`، `getMagazineArticlesForAuthor`، `getMagazineArticlesForGenre`، `getMagazineArticlesForCountry`) و تمام شاردهای Sitemap با `cachePublicData` (کش ۵ دقیقه‌ای برای مجله و ۱ ساعته برای Sitemap، متصل به تگ `PUBLIC_CONTENT_TAG`) کش شدند.
- تأیید شد که `app/api/admin/blog/route.ts` و `app/api/admin/blog/[id]/route.ts` با `withPublicContentInvalidation` پوشانده شده‌اند؛ بنابراین هر تغییر ادمین کش عمومی را فوراً باطل می‌کند.
- **الزامات امنیتی کش:** هیچ داده کاربری، کوکی سشن، علاقه‌مندی یا یادداشت شخصی وارد کش عمومی نشده است و تغییر کورکورانه `force-dynamic` به Static در مسیرهای وابسته به سشن انجام نشد.

### فاز ۴ — اصلاح تخصصی قالب مجله قفسه و فهرست مطالب
- **حذف H1 دوگانه و تکرار DOM:** در `app/blog/[slug]/page.tsx` یک بلوک پاسخ‌گوی واحد (یک `<h1>` در HTML) جایگزین دو بلوک مجزای موبایل و دسکتاپ شد.
- **فهرست مطالب قابل خزش (TOC):** یک `<nav aria-label="فهرست مطالب مقاله">` سرور-رندرشده با لینک‌های استاندارد `<a href="#section-...">` در بالای متن مقالات دارای ۲+ بخش `<h2>` اضافه شد و آیتم‌های مودال در `ArticleReadingExperience.tsx` نیز از `<button>` به `<a href="#...">` تبدیل شدند.
- **اصلاح Regex هدینگ‌ها و شمارش کلمات:** `lib/blog/article-content.ts` اکنون هدینگ‌های دارای attribute را نیز پشتیبانی و `wordCount` واقعی محاسبه می‌کند.
- **تکمیل E-E-A-T و Schema:** نمایش مرئی نام نویسنده (در صورت وجود واقعی)، تاریخ انتشار و تاریخ آخرین به‌روزرسانی (در صورت تفاوت بیش از ۲۴ ساعت)، و تکمیل `BlogPosting` Schema.
- **اصلاح `BlogBookEmbed` و `MagazineRelatedEntities`:** تبدیل `<h2>` تزریقی `BlogBookEmbed` به `<p>`، حذف رندر تیتر خالی «مرتبط با این نوشته» در نبود موجودیت مرتبط، حذف `div[data-reading-extras]` تودرتو، افزودن `alt` توصیفی به جلد کتاب‌ها و `encodeURIComponent` روی اسلاگ نویسنده/ژانر.
- **بهینه‌سازی `/blog` و `/blog/category/[slug]`:** قابل‌مشاهده کردن `<h1>` در `/blog`، ارتقای Title به `مجله قفسه | خلاصه کتاب، نقد ادبی و فلسفه برای زندگی` و افزودن `CollectionPage` + `BreadcrumbList` JSON-LD.

### فاز ۵ — شبکه لینک‌سازی داخلی مقیاس‌پذیر
- **الگوریتم جدید مقالات مرتبط (`lib/blog/service.ts`):** امتیازدهی موجودیت‌محور بر اساس اشتراک کتاب (`+10`)، اشتراک نویسنده (`+8` — اتصال خودکار خلاصه کتاب به بیوگرافی نویسنده در «چهره‌های ادبیات»)، اشتراک ژانر (`+4`)، هم‌دسته‌بندی (`+2`) + ترتیب چرخشی همسایه‌ها (`publishedAt < current`) تا مقالات قدیمی‌تر دیگر یتیم نشوند.
- **اتصال کشورها به «اطلس ادبیات»:** تابع `getMagazineArticlesForCountry` به `lib/blog/service.ts` و `components/reference/ReferencePublicView.tsx` اضافه شد تا صفحات `/countries/[slug]` به مقالات اطلس ادبیات و خلاصه/بیوگرافی نویسندگان همان کشور متصل شوند.
- **تکمیل صفحات مراجع (`ReferencePublicView.tsx`):** افزودن Breadcrumb مرئی و `BreadcrumbList` + `Person`/`Organization`/`CollectionPage` JSON-LD و تصحیح `og:type`.

### فاز ۶ — بهبود سئوی صفحه اصلی
- **اصلاح ۴ تگ `<h1>` به ۱ تگ `<h1>`:** در `components/home/HomeHeroSlider.tsx` فقط اسلاید اول `<h1>` و سایر اسلایدها `<h2>` رندر می‌کنند (بدون تغییر ظاهری).
- **افزودن Metadata و Schema به `app/page.tsx`:** تعریف `generateMetadata` اختصاصی با `canonical: "/"` (با حفظ مقادیر ادمین در صورت ثبت) و افزودن `Organization` + `WebSite` (`SearchAction`) JSON-LD.
- **ارتقای جایگاه مجله در صفحه اصلی:** سکشن `HomeBlog` (دسته‌های مجله + مقالات منتخب) از آخرین بخش صفحه به بلافاصله پس از `HomeBooks` منتقل شد.

### فاز ۷ و ۸ — ریشه‌یابی اسلاگ‌های هگز، پاک‌سازی متادیتای کپی‌شده و اعتبارسنجی انتشار
- **ریشه‌یابی و اصلاح تولید Slug آینده (`lib/book/slug.ts`):** تابع `slugify` اکنون پیش از نرمال‌سازی، رشته‌های Percent-encoded را به‌صورت امن `decodeURIComponent` می‌کند تا هرگز اسلاگ هگزادسیمال (`38951-d8-b3-...`) تولید نشود. (URLهای موجود دیتابیس تغییر نکرده‌اند.)
- **حذف متادیتای فروشگاهی کپی‌شده در ایمپورت و نمایش:**
  - در `lib/importers/iranketab/reference-profile-input.ts` متادیتای قالبی «معرفی و خرید کتاب...» پیش از ذخیره حذف می‌شود.
  - در `ReferencePublicView.tsx` هنگام تولید Meta Description برای صفحات مرجع موجود، اگر توضیح ذخیره‌شده با «معرفی و خرید کتاب» شروع شود، به‌صورت خودکار با توضیح استاندارد قفسه جایگزین می‌شود (بدون حذف داده دیتابیس).
- **استاندارد اعتبارسنجی انتشار مقالات (`lib/blog/seo-validation.ts` + APIهای ادمین):**
  - ماژول `evaluateBlogPostSeo` ایجاد و در `POST /api/admin/blog` و `PUT /api/admin/blog/[id]` متصل شد: از انتشار مقاله با خطای ساختاری (مثل وجود `<h1>` درون بدنه یا Canonical نامعتبر) جلوگیری و هشدارهای راهنمای سئو (`seoWarnings`) و وضعیت بخش‌های خلاصه کتاب (`summarySections`) را بازمی‌گرداند.

---

## ۲. جدول مقایسه قبل و بعد (سطح کد و ساختار خروجی)

| محور بررسی | وضعیت قبل از اصلاح | وضعیت بعد از اصلاح (Local) |
|---|---|---|
| **Canonical در `/search` و صفحات بدون متادیتا** | وراثت اشتباه `canonical: /` از `RootLayout` + `index, follow` | حذف `canonical` سراسری؛ `/search` دارای `noindex, follow` و `canonical: /search` |
| **دامنه `www.qafasehman.ir`** | پاسخ HTTP 200 (تکرار کل دامنه) | ریدایرکت دائمی در `next.config.ts` + دستور Nginx آماده اجرا |
| **تعداد `<h1>` در صفحه اصلی** | ۴ تگ `<h1>` هم‌زمان | دقیقاً ۱ تگ `<h1>` |
| **تعداد `<h1>` در مقالات مجله** | ۲ تگ `<h1>` تکراری (موبایل/دسکتاپ) | دقیقاً ۱ تگ `<h1>` پاسخ‌گو |
| **تگ‌های `<main>` تودرتو** | ۲ تا ۳ `<main>` در مجله، کتاب‌ها، جست‌وجو و مراجع | دقیقاً ۱ `<main>` واحد در `PublicShell` |
| **زوم موبایل (`viewport`)** | `user-scalable=no, maximum-scale=1` | آزاد و استاندارد WCAG |
| **فهرست مطالب مقالات (TOC)** | ۰ لینک `<a href="#...">` در HTML اولیه | فهرست مطالب سرور-رندرشده با لینک‌های `#section-...` + مودال لینک‌دار |
| **ساختار `sitemap.xml`** | ۱ فایل ۸.۸۲ مگابایتی با ۳۹٬۲۶۸ URL و `lastmod: new Date()` | Sitemap Index تفکیک‌شده (`/sitemaps/*.xml`، سقف ۱۰٬۰۰۰ URL) با `lastmod` واقعی |
| **داده‌های ساختاریافته (JSON-LD)** | فقط در `/book/[id]` و `/blog/[slug]` (ناقص) | کامل در خانه (`Organization`+`WebSite`)، مقالات (`BlogPosting` کامل)، آرشیو/دسته مجله، نویسنده/مترجم (`Person`)، ناشر، ژانر و کشور |
| **لینک‌سازی مقالات مرتبط** | همیشه ۳ مقاله جدیدتر همان دسته (یتیمی مقالات قدیم) | امتیازدهی موجودیت‌محور (کتاب/نویسنده/ژانر/دسته) + چرخش همسایه‌ها + اتصال `/countries/` به اطلس ادبیات |
| **تولید اسلاگ جدید و متادیتای ایمپورت** | تولید اسلاگ هگز (`d8-b3-...`) و متادیتای «خرید کتاب» | Decode خودکار در `slugify` + فیلتر متادیتای فروشگاهی در ایمپورت و رندر |

---

## ۳. فهرست فایل‌های ایجادشده و تغییریافته

### فایل‌های جدید
- `lib/seo/sitemap-xml.ts`
- `lib/seo/sitemap-service.ts`
- `lib/seo/seo-audit-fixes.test.ts`
- `lib/blog/seo-validation.ts`
- `app/sitemap.xml/route.ts`
- `app/sitemaps/[name]/route.ts`
- `docs/seo/SEO_STANDARDS.md`
- `docs/seo/SEO_DEPLOYMENT_CHECKLIST.md`
- `docs/seo/SEO_IMPLEMENTATION_REPORT.md`

### فایل‌های ویرایش‌شده (و فایل حذف‌شده جایگزین)
- حذف `app/sitemap.ts` (جایگزین‌شده با `app/sitemap.xml/route.ts` جهت جلوگیری از تداخل مسیر)
- `next.config.ts`
- `app/layout.tsx`، `app/page.tsx`، `app/robots.ts`
- `lib/seo/site.ts`، `lib/seo/metadata.ts`، `lib/seo/structured-data.ts`
- `lib/blog/article-content.ts`، `lib/blog/service.ts`
- `lib/book/slug.ts`، `lib/importers/iranketab/reference-profile-input.ts`
- `app/blog/page.tsx`، `app/blog/[slug]/page.tsx`، `app/blog/category/[slug]/page.tsx`
- `app/search/page.tsx`، `app/books/page.tsx`، `app/explore/page.tsx`، `app/lists/page.tsx`، `app/contact/page.tsx`
- `app/authors/page.tsx`، `app/publishers/page.tsx`، `app/translators/page.tsx`
- `app/book/[id]/quotes/page.tsx`، `app/[username]/page.tsx`
- `app/api/admin/blog/route.ts`، `app/api/admin/blog/[id]/route.ts`
- `components/home/HomeHeroSlider.tsx`
- `components/blog/BlogBookEmbed.tsx`، `components/blog/ArticleReadingExperience.tsx`، `components/blog/MagazineRelatedEntities.tsx`
- `components/reference/ReferencePublicView.tsx`
- `components/layout/PublicStaticPage.tsx`، `components/layout/StaticContentPage.tsx`، `components/profile/FollowListPage.tsx`

---

## ۴. نتایج اعتبارسنجی نهایی و تست‌های عملی (Final Validation Results)

| بررسی | نتیجه | شواهد واقعی اندازه‌گیری‌شده |
|---|---|---|
| **TypeScript Check کل پروژه** (`npm run typecheck`) | **موفق (`EXIT: 0`)** | صفر خطای تایپ در کل پروژه |
| **ESLint کل پروژه** (`npm run lint`) | **موفق (۰ خطا)** | `0 errors, 4 warnings` (هر ۴ هشدار از پیش موجود در `app/auth/reset-password/page.tsx` و `ReadingListTermsManager.tsx`، صفر هشدار در فایل‌های سئو) |
| **Production Build کامل** (`npm run build`) | **موفق (`EXIT: 0`)** | کل ۱۷۷ مسیر استاتیک/داینامیک ساخته شدند (`Compiled successfully in 21.2s` با کش گرم Turbopack، `Finished TypeScript in 11.1s`). *علت کندی بیلد سرد اولیه (۱۳.۳ دقیقه):* هشدار از پیش موجود `lib/server/local-upload.ts:13` که الگوی مسیر آن ۲۶٬۴۹۹ فایل در `.local-upload-metadata` را اسکن می‌کرد (نامرتبط با تغییرات سئو). |
| **تست‌های واحد سئو، مجله، اسلاگ و ابطال کش** | **موفق (۲۰ از ۲۰ + `public-data.test.ts` پاس)** | شامل `lib/cache/public-data.test.ts` (تأیید ایزوله‌سازی آرگومان‌ها و انقضای کش پس از نوشتن موفق)، `lib/seo/seo-audit-fixes.test.ts`، `site.test.ts`، `article-content.test.ts`، `slug.test.ts` |
| **تست زنده سرور Local (`next start -p 3099`)** | **موفق (۱۰۰٪ صفحات کلیدی بررسی شدند)** | `/`، `/blog`، `/blog?q=مسخ`، `/blog?page=2`، `/blog/category/کتاب-در-۱۰-صفحه`، `/blog/مسخ`، `/books`، `/books?q=مسخ`، `/search?q=مسخ`، `/book/*`، `/authors/*`، `/translators/*`، `/countries/*` همگی با `H1: 1`، `main: 1`، `robots` و `canonical` صحیح |
| **ریدایرکت `www.qafasehman.ir`** | **موفق (`308`)** | تست `Host: www.qafasehman.ir` روی `/blog` ← کد `308` با `Location: https://qafasehman.ir/blog` |
| **لینک‌سازی دوطرفه (Book ↔ Blog ↔ Author)** | **موفق (اثبات‌شده در HTML زنده)** | `/blog/مسخ` به کتاب و نویسنده متصل است و هر دو صفحه کتاب و نویسنده در HTML اولیه به `/blog/مسخ` لینک معکوس دارند؛ فهرست مطالب مقاله `۷۶` لینک `#section-...` تولید کرد. |
| **ایمنی حساب کاربری و عدم نشت کش** | **موفق** | `/account` برای کاربر مهمان با `307` به `/auth/login?redirect=%2Faccount` هدایت می‌شود؛ هیچ داده سشن وارد `cachePublicData` نشده است. |

### ۴.۱ ممیزی کامل صفحات مشمول `noindex` جدید
- `/search` و `/search?q=...`: همیشه `noindex, follow` (نتایج جست‌وجوی داخلی).
- `/books` با پارامتر فیلتر/جست‌وجو (`?q=`، `?genre=`، `?author=`، `?translator=`، `?publisher=`، `?country=`، `?sort=`): `noindex, follow` — صفحه اصلی `/books` و `/books?page=2+` کاملاً `index, follow` باقی مانده‌اند.
- `/blog` و `/blog/category/[slug]` با پارامتر `?q=`، `?sort=` یا `?category=`: `noindex, follow` — صفحات اصلی و صفحه‌بندی `?page=2+` کاملاً `index, follow` هستند.
- صفحات ۴۰۴ (موجودیت یافت‌نشده) و پروفایل‌های خصوصی کاربران (`isPrivate === true`): `noindex, nofollow`.
- **تأیید نهایی:** هیچ صفحه عمومی و ارزشمند قابل ایندکسی به‌صورت ناخواسته `noindex` نشده است.

### ۴.۲ مقایسه پوشش Sitemap جدید با Sitemap قبلی
- **ساختار قبلی:** یک فایل ۸.۸۲ مگابایتی (`/sitemap.xml`) شامل مسیرهای استاتیک (بدون `/genres`) + کتاب‌ها + مراجع + مقالات + دسته‌ها + صفحات استاتیک + لیست‌ها.
- **ساختار جدید (Sitemap Index):** `/sitemap.xml` ← ۷ زیرنقشه تفکیک‌شده در لوکال (`pages.xml`، `blog.xml`، `categories.xml`، `books-1.xml`، `authors-1.xml`، `translators-1.xml`، `publishers-1.xml`؛ در کل ۷۸۹ URL در دیتابیس لوکال، و در Production با شاردینگ ۱۰٬۰۰۰ تایی تمام ۳۹٬۲۶۸+ URL را پوشش می‌دهد).
- **تفاوت‌های عمدی و مستند:**
  1. افزودن `/genres` به `pages.xml` (قبلاً جا افتاده بود).
  2. استفاده از `lastmod` واقعی دیتابیس به‌جای `new Date()` ساختگی.
  3. افزودن مشروط `/classics/sitemap.xml` فقط زمانی که `CLASSICS_ENABLED !== "false"` و `CLASSICS_PUBLIC_INDEX === "true"` باشد.
  4. **هیچ گروهی از URLهای معتبر قبلی حذف نشده است.**

### ۴.۳ اندازه‌گیری عملکرد (Cold در برابر Warm روی سرور Local Production)
> **توضیح شفاف:** اعداد زیر روی سرور محلی (`next start` متصل به دیتابیس لوکال) اندازه‌گیری شده‌اند و معادل TTFB سرور Production نیستند؛ برای سنجش دقیق اثر در Production باید پس از دیپلوی روی سرور اصلی مجدداً اندازه‌گیری شوند.

| مسیر | Cold TTFB (ms) | Warm TTFB (ms) | نکته |
|---|---:|---:|---|
| `/sitemap.xml` | 85 | **4** | کش `cachePublicData` + هدر `s-maxage=3600` |
| `/` (صفحه اصلی) | 202 | **32** | ۱ تگ `<h1>`، `Organization`+`WebSite` JSON-LD |
| `/blog` | 23 | **22** | `BreadcrumbList`+`CollectionPage` JSON-LD |
| `/blog/مسخ` | 227 | **100** | ۷۶ لینک TOC، `BlogPosting`+`BreadcrumbList` |
| `/book/شکست` | 56 | **20** | `Book`+`BreadcrumbList` JSON-LD |
| `/authors/...` | 47 | **11** | `Person`+`BreadcrumbList`، عنوان تمیز بدون «ایران کتاب» |

### ۴.۴ سه خطای کشف و رفع‌شده حین تست زنده لوکال
1. حذف آخرین `<main>` تودرتو در `components/books/BookArchiveFilters.tsx:951` (تبدیل به `<section aria-label="فهرست کتاب‌ها">`) که باعث `main: 2` در `/books` و صفحات مراجع می‌شد.
2. افزودن `<h1 className="sr-only">آرشیو کتاب‌های قفسه</h1>` به `app/books/page.tsx` (رفع `H1: 0`).
3. افزودن `sanitizeImportedStoreTitle` در `components/reference/ReferencePublicView.tsx` برای حذف عبارت کپی‌شده `| ایران کتاب` از `seoTitle` مراجع قدیمی در زمان رندر (بدون تغییر دیتابیس).

### ۴.۵ وضعیت آمادگی انتشار
**وضعیت نهایی: `READY FOR DEPLOYMENT`** (با رعایت اجرای دستور Nginx در [SEO_DEPLOYMENT_CHECKLIST.md](./SEO_DEPLOYMENT_CHECKLIST.md) پس از تأیید مدیر پروژه).

---

## ۵. موارد باقی‌مانده و تغییرات نیازمند تأیید انسانی

1. **مهاجرت ۸٬۵۲۹ اسلاگ هگزادسیمال موجود (`/authors/`، `/translators/`، `/publishers/`) و ادغام کتاب‌های تکراری (`-2`):**
   - هیچ URL موجودی تغییر داده نشده است. برنامه مهاجرت امن پیشنهادی (پس از تأیید و دریافت گزارش Performance/Indexing از GSC):
     1. تولید اسلاگ تمیز با `slugify` اصلاح‌شده و ذخیره اسلاگ قبلی در جدول Alias/Redirect.
     2. تنظیم `permanentRedirect` (۳۰۱/۳۰۸) از اسلاگ هگز قدیم به اسلاگ جدید.
     3. به‌روزرسانی خودکار Canonical، Sitemap و لینک‌های داخلی.
     4. پایش ۴۰۴ها و نرخ ایندکس در GSC طی ۶۰ روز.
2. **بازنویسی موردی Title و Meta Description ۱۸ خلاصه کتاب موجود در پنل ادمین:**
   - محتوا و عنوان هیچ مقاله منتشرشده‌ای به‌صورت خودکار تغییر داده نشد. پیشنهاد می‌شود پس از دیپلوی، ابتدا برای ۶ خلاصه کلیدی (*صد سال تنهایی*، *آنا کارنینا*، *مسخ*، *برادران کارامازوف*، *جنایت و مکافات*، *شازده کوچولو*) عنوان سئو با الگوی پیشنهادی (`خلاصه کتاب [نام کتاب]؛ داستان کامل و تحلیل | قفسه`) و باکس «خلاصه سریع» به صورت دستی در پنل ادمین تکمیل شود.
3. **تنظیم Nginx ریدایرکت ۳۰۱ برای `www` و کشینگ Edge/CDN برای مهمان‌ها:** دستور آماده در [SEO_DEPLOYMENT_CHECKLIST.md](./SEO_DEPLOYMENT_CHECKLIST.md) قرار دارد و نیازمند اجرا توسط مدیر سرور است.
4. **Migration دیتابیس:** برای تغییرات انجام‌شده در این مرحله **هیچ Migration دیتابیسی نیاز نبود** و سازگاری ۱۰۰٪ با دیتابیس فعلی حفظ شده است.

---

## ۶. روش Rollback و پایش در Search Console

- **Rollback:** از آنجا که هیچ تغییر اسکیمای دیتابیس یا تغییر URL منتشرشده‌ای اعمال نشده، بازگردانی در صورت بروز هرگونه خطا صرفاً با بازگشت به نسخه/Image قبلی اپلیکیشن انجام می‌شود.
- **شاخص‌های پایش در Search Console (روز ۷، ۳۰ و ۹۰ پس از انتشار):**
  - گزارش **Sitemaps**: ثبت و پردازش جداگانه `sitemaps/blog.xml`، `sitemaps/categories.xml`، `sitemaps/books-*.xml` و `sitemaps/authors-*.xml`.
  - گزارش **Crawl Stats**: کاهش `Average Response Time` و افزایش سهم خزش `/blog/`.
  - گزارش **Performance**: رشد Clicks، Impressions، CTR و بهبود Average Position در فیلتر `/blog/` و ۶ خلاصه کلیدی.
