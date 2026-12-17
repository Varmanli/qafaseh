# چک‌لیست آماده انتشار اصلاحات سئوی «قفسه» (Production Deployment Checklist)

> **هشدار:** هیچ‌یک از مراحل زیر بدون تأیید صریح مدیر پروژه در Production اجرا نشود.

---

## ۱. پیش‌نیازهای قبل از انتشار (Pre-Deployment — اعتبارسنجی‌شده در Local)

- [x] تأیید پاس شدن `npm run typecheck` روی کل پروژه (`EXIT: 0`، صفر خطا).
- [x] تأیید پاس شدن `npm run lint` روی کل پروژه (`0 errors`، صفر هشدار در فایل‌های سئو).
- [x] تأیید پاس شدن تست‌های واحد سئو و ابطال کش (`lib/cache/public-data.test.ts` + ۲۰ تست سئو/مجله/اسلاگ).
- [x] تأیید پاس شدن `npm run build` (۱۷۷ مسیر با موفقیت ساخته شدند، `EXIT: 0`).
- [x] تأیید تست زنده سرور لوکال روی صفحات کلیدی (`H1: 1`، `main: 1`، `Canonical`، `Schema`، `Sitemap Index`، `robots.txt`، لینک‌سازی دوطرفه، ریدایرکت `www` و محافظت `/account`).
- [x] بررسی `git diff --stat` جهت اطمینان از عدم تغییر در داده‌های دیتابیس، URLهای ایندکس‌شده یا بخش‌های نامرتبط.
- [ ] بررسی اینکه متغیرهای محیطی `APP_URL=https://qafasehman.ir` و وضعیت `CLASSICS_ENABLED` / `CLASSICS_PUBLIC_INDEX` مطابق سیاست فعلی Production تنظیم شده‌اند.

---

## ۲. تنظیمات پیشنهادی سرور Production (Nginx — نیازمند اجرای دستی پس از تأیید)

برای حذف تکرار دامنه `www.qafasehman.ir` در لایه Nginx (پیش از رسیدن درخواست به Next.js) و بهبود سرعت:

```nginx
# 1) Redirect permanent www -> non-www
server {
    listen 80;
    listen 443 ssl http2;
    server_name www.qafasehman.ir;

    # گواهی SSL فعلی دامنه را اینجا نگه دارید
    return 301 https://qafasehman.ir$request_uri;
}
```

- [ ] تست پیکربندی با `sudo nginx -t` پیش از `sudo systemctl reload nginx`.
- [ ] بررسی عدم وجود Redirect Loop روی `http://qafasehman.ir/`، `http://www.qafasehman.ir/` و `https://www.qafasehman.ir/`.
- [ ] (پیشنهادی میان‌مدت) فعال‌سازی `brotli` و کشینگ Nginx/CDN صرفاً برای درخواست‌های بدون کوکی احراز هویت (با حفظ Bypass کامل برای کاربران لاگین‌شده و مسیرهای `/api/`، `/admin/`، `/account/`).

---

## ۳. اعتبارسنجی بلافاصله پس از انتشار (Post-Deployment Smoke Test)

- [ ] `https://www.qafasehman.ir/` → کد `301` یا `308` به `https://qafasehman.ir/`.
- [ ] `https://qafasehman.ir/robots.txt` → کد `200`، معرفی `https://qafasehman.ir/sitemap.xml` و مسدودسازی مسیرهای خصوصی.
- [ ] `https://qafasehman.ir/sitemap.xml` → کد `200`، `Content-Type: application/xml`، ساختار `<sitemapindex>` شامل `pages.xml`، `blog.xml`، `categories.xml`، `books-1.xml`، `authors-1.xml` و...
- [ ] `https://qafasehman.ir/sitemaps/blog.xml` → کد `200`، شامل تمام ۵۰ مقاله منتشرشده با `lastmod` واقعی.
- [ ] `https://qafasehman.ir/` → دقیقاً `1` تگ `<h1>`، `1` تگ `<main>`، وجود `Organization` و `WebSite` JSON-LD، بدون `user-scalable=no`.
- [ ] `https://qafasehman.ir/search?q=مسخ` → `<meta name="robots" content="noindex, follow">` و `<link rel="canonical" href="https://qafasehman.ir/search">`.
- [ ] `https://qafasehman.ir/blog/خلاصه-کامل-صد-سال-تنهایی-داستان-پایان-و-تحلیل-خانواده-بوئندیا`:
  - دقیقاً `1` تگ `<h1>` و `1` تگ `<main>`
  - وجود فهرست مطالب سرور-رندرشده با لینک‌های `<a href="#section-...">`
  - وجود `BlogPosting` کامل (دارای `publisher` و `wordCount`) و `BreadcrumbList`
  - نمایش لینک‌های مرتبط مبتنی بر موجودیت (از جمله ارتباط با نویسنده/مقالات مرتبط بدون تکرار صرف ۳ مقاله آخر)
- [ ] `https://qafasehman.ir/authors/gabryl-garsya-markz` و `https://qafasehman.ir/countries/...`:
  - دقیقاً `1` تگ `<main>`، وجود Breadcrumb و `Person`/`CollectionPage` JSON-LD، عدم نمایش متادیتای «معرفی و خرید کتاب های...».
- [ ] تست ورود به حساب کاربری، علاقه‌مندی، امتیازدهی و کتابخانه شخصی (اطمینان از عدم نشت کش بین کاربران).

---

## ۴. اقدامات Google Search Console پس از انتشار

- [ ] بازبینی ثبت `https://qafasehman.ir/sitemap.xml` در بخش Sitemaps (گوگل زیرنقشه‌های Sitemap Index را خودکار کشف می‌کند).
- [ ] اجرای URL Inspection + Request Indexing روی صفحه اصلی، `/blog` و ۶ خلاصه کلیدی.
- [ ] تست Rich Results Test روی یک مقاله، یک صفحه کتاب، یک نویسنده و صفحه اصلی.
- [ ] ثبت Baseline شاخص‌ها در روز انتشار و مقایسه در روزهای ۷، ۳۰ و ۹۰:
  - Crawl Stats: `Average Response Time` و سهم خزش `/blog/`
  - Page Indexing: نسبت ایندکس جداگانه `sitemaps/blog.xml` در برابر `sitemaps/books-*.xml` و `sitemaps/authors-*.xml`
  - Performance: Clicks، Impressions، CTR و Average Position برای فیلتر `/blog/`

---

## ۵. روش Rollback در صورت بروز خطا

1. بازگشت به Commit یا Docker Image قبلی Production (از آنجا که هیچ Migration مخرب یا تغییری در دیتابیس اعمال نشده، Rollback کد کاملاً ایمن و بدون از دست رفتن داده است).
2. در صورت اعمال تغییر Nginx، بازگرداندن فایل پیکربندی قبلی Nginx و اجرای `nginx -t && systemctl reload nginx`.
