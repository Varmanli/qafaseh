# استاندارد دائمی سئوی «قفسه» (SEO Engineering & Editorial Standards)

این سند استانداردهای دائمی فنی و محتوایی سئوی پروژه **قفسه** (`https://qafasehman.ir`) را تعیین می‌کند. هر ویژگی، صفحه یا مقاله جدید پیش از ادغام کد یا انتشار باید با این استانداردها منطبق باشد.

---

## ۱. استاندارد دامنه، URL و Canonical

1. **دامنه رسمی (Canonical Origin):** فقط `https://qafasehman.ir` (بدون `www` و بدون Trailing Slash در مسیرهای غیراصلی).
2. **منبع واحد تولید Canonical:** تمام صفحات عمومی باید از `buildPageMetadata` در `lib/seo/metadata.ts` و `normalizeCanonicalPath` در `lib/seo/site.ts` استفاده کنند.
3. **ممنوعیت Canonical سراسری در `RootLayout`:** در `app/layout.tsx` هرگز نباید `alternates.canonical` تنظیم شود تا هیچ صفحه فرزندی به اشتباه کنونیکال `/` به ارث نبرد.
4. **مدیریت صفحات جست‌وجو، فیلتر و صفحه‌بندی:**
   - `/search` و هر صفحه آرشیو دارای پارامترهای جست‌وجو یا فیلتر (`?q=`، `?sort=`، `?genre=`، `?category=` و...) باید `robots: { index: false, follow: true }` داشته باشد.
   - صفحات صفحه‌بندی تمیز بدون فیلتر (`?page=2+`) باید Canonical خودارجاع (`/blog?page=2`) و Title متمایز با شماره صفحه داشته باشند.
5. **تولید Slug تمیز:** تمام اسلاگ‌ها باید از طریق `slugify` در `lib/book/slug.ts` ساخته شوند که رشته‌های Percent-encoded را پیش از نرمال‌سازی Decode می‌کند و هرگز اسلاگ هگزادسیمال (`d8-b3-...`) تولید نمی‌کند.

---

## ۲. استاندارد ساختار HTML معنایی و موبایل

1. **دقیقاً یک `<h1>` در هر صفحه:** هر صفحه عمومی باید یک و فقط یک تگ `<h1>` مرئی و معنادار داشته باشد (هرگز دو `<h1>` جداگانه برای موبایل/دسکتاپ یا چند `<h1>` در اسلایدر ساخته نشود).
2. **دقیقاً یک `<main>` در هر صفحه:** تگ `<main>` واحد توسط `PublicShell` رندر می‌شود؛ صفحات داخلی نباید `<main>` تودرتو رندر کنند.
3. **سلسله‌مراتب Headingها:** تیترهای بدنه مقاله فقط از `<h2>` و `<h3>` استفاده کنند (تگ `<h1>` درون بدنه مقاله ممنوع است). کامپوننت‌های Embed (مثل کارت کتاب درون مقاله) نباید از `<h2>` استفاده کنند.
4. **فهرست مطالب قابل خزش (TOC):** مقالات دارای ۲ یا چند بخش `<h2>` باید فهرست مطالب سرور-رندرشده با لینک استاندارد `<a href="#section-...">` داشته باشند.
5. **دسترسی‌پذیری موبایل:** در `viewport` هرگز `userScalable: false` یا `maximumScale: 1` تنظیم نشود.

---

## ۳. استاندارد Metadata و داده‌های ساختاریافته (Structured Data)

| نوع صفحه | Schema الزامی | Open Graph Type | الزامات خاص |
|---|---|---|---|
| **صفحه اصلی (`/`)** | `Organization` + `WebSite` (`SearchAction`) | `website` | Canonical اختصاصی `/` |
| **مقاله مجله (`/blog/[slug]`)** | `BlogPosting` + `BreadcrumbList` | `article` | `publisher`، `inLanguage: "fa-IR"`، `wordCount`، `datePublished`، `dateModified`، `article:published_time`؛ فقط داده‌های واقعی |
| **آرشیو و دسته‌بندی مجله** | `CollectionPage` + `BreadcrumbList` | `website` | `noindex` روی `?q=` و `?sort=` |
| **صفحه کتاب (`/book/[id]`)** | `Book` + `BreadcrumbList` | `book` | `AggregateRating` فقط در صورت وجود امتیاز واقعی (`ratingCount > 0`) |
| **نویسنده / مترجم** | `Person` + `BreadcrumbList` | `profile` | ممنوعیت ذخیره یا نمایش متادیتای فروشگاهی («معرفی و خرید کتاب...») |
| **ناشر** | `Organization` + `BreadcrumbList` | `website` | Breadcrumb و Canonical اختصاصی |
| **ژانر / کشور** | `CollectionPage` + `BreadcrumbList` | `website` | اتصال دوطرفه کشورها به «اطلس ادبیات» |

> **قانون صداقت Schema:** هیچ امتیاز، نقد، نویسنده، تاریخ یا داده ساختگی نباید در JSON-LD قرار گیرد و هر داده ساختاریافته باید با محتوای مرئی صفحه هم‌خوان باشد.

---

## ۴. استاندارد Sitemap و Robots

1. `/sitemap.xml` همیشه به‌صورت **Sitemap Index** سرو می‌شود و زیرنقشه‌ها در `/sitemaps/[name]` با سقف ۱۰٬۰۰۰ URL در هر فایل (`SITEMAP_CHUNK_SIZE`) تفکیک می‌شوند (`pages.xml`، `blog.xml`، `categories.xml`، `books-N.xml`، `authors-N.xml`، `translators-N.xml`، `publishers-N.xml`).
2. `lastmod` باید صرفاً تاریخ واقعی تغییر محتوا (`updatedAt`) باشد؛ استفاده از `new Date()` ثابت ممنوع است.
3. صفحات پیش‌نویس، خصوصی، تکراری غیرکانونیک و `noindex` هرگز نباید وارد Sitemap شوند.
4. `robots.txt` مسیرهای خصوصی (`/admin`، `/api`، `/account`، `/dashboard`، `/settings`، `/wishlist`، `/feed`، `/reading`، `/loans`، `/auth`) را مسدود و `sitemap.xml` (و در صورت فعال‌سازی عمومی، `/classics/sitemap.xml`) را معرفی می‌کند.

---

## ۵. استاندارد کشینگ امن (Cache Safety)

1. داده‌های عمومی صرف (مقالات، کتاب‌های عمومی، موجودیت‌های مرجع، نقشه سایت) از طریق `cachePublicData` کش و پس از هر تغییر ادمین با `invalidatePublicContent()` باطل می‌شوند.
2. داده‌های شخصی کاربر (سشن، امتیاز شخصی، علاقه‌مندی، یادداشت خصوصی، کتابخانه شخصی) هرگز نباید وارد `cachePublicData` یا کش عمومی Edge/Nginx شوند.

---

## ۶. استاندارد تحریریه و انتشار مقالات مجله (پیش از Publish)

تمام مقالات پیش از انتشار باید با ماژول `evaluateBlogPostSeo` (`lib/blog/seo-validation.ts`) منطبق باشند:
- **عنوان SEO:** دقیق، متناسب با Search Intent (الگوی پیشنهادی برای خلاصه کتاب‌ها: `خلاصه کتاب [نام کتاب]؛ داستان کامل و تحلیل | قفسه` — اختیاری و متناسب با اثر)، ترجیحاً زیر ۶۰ کاراکتر.
- **Meta Description:** اختصاصی، ۷۰ تا ۱۶۰ کاراکتر، بدون بریدگی نامناسب.
- **ساختار پیشنهادی خلاصه کتاب‌ها (اختیاری بر اساس داده واقعی):** معرفی کوتاه کتاب، خلاصه سریع ۱ تا ۲ دقیقه‌ای، خلاصه کامل داستان، راهنمای شخصیت‌ها، تحلیل اثر، تحلیل پایان، منابع و خلاصه صوتی (در صورت وجود).
- **لینک‌سازی داخلی اجباری:** ثبت `relatedBookIds`، `relatedAuthorIds` و `relatedGenreIds` در پنل ادمین + حداقل ۲ لینک متنی مرتبط به صفحات داخلی قفسه.
- **تصاویر:** نام فایل تمیز، فرمت بهینه و `alt` توصیفی برای تمام تصاویر.
