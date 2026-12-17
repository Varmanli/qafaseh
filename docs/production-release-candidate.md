# گزارش نامزد انتشار نسخه جدید قفسه (Release Candidate Report)

> **وضعیت مرحله ۲:** بررسی، آزمایش ایزوله و آماده‌سازی Release Candidate انجام شد.
> **محدودیت‌های رعایت‌شده:** هیچ Commit، Push، Merge در `master`، Deploy یا Migration روی Production انجام نشده؛ وضعیت انتشار هیچ اثری تغییر نکرده و هیچ فایل مهمی حذف یا بازنویسی نشده است.
> **مخزن:** `c:\Users\amirhosein\Desktop\Project\multi-project-deploy\ghafaseh` (Branch: `codex/classics-integration`, HEAD: `5c972d6`, پایه Production: `master` / `628de73`)

---

## خلاصه وضعیت آمادگی (RC Readiness Summary)

| محور | وضعیت | خلاصه نتیجه |
| :--- | :---: | :--- |
| **کیفیت کد و Build** | **PASS** | `typecheck` (۰ خطا)، `lint` (۰ خطا)، `npm test` (۴۵۳ قبول، ۰ خطا)، `test:security` (۱۹ قبول، ۰ خطا)، `npm run build` Standalone (موفق، ۰ نشت فایل خصوصی)، `npm audit --omit=dev --audit-level=high` (موفق). |
| **ایمنی دیتابیس و Rehearsal** | **PASS** | `0080` تا `0084` با `migration-manifest.json` (۸۵/۸۵) تطابق ۱۰۰٪ دارند. اجرای آزمایشی کامل روی دیتابیس ایزوله (`qafaseh_rc_rehearsal_tmp`) با `shahnameh` و `golestan` و آزمون تکرارپذیری (Idempotency) با صفر خطا و صفر Conflict موفق شد. |
| **رسانه‌ها و فونت‌ها** | **PASS** | Manifest کامل (`1,266` فایل رسانه = `421.38 MB` با `missing: 0` + `33` فایل فونت = `1.92 MB`) تولید و آزمون ایمنی انتقال رسانه (۸/۸ مورد) با موفقیت پاس شد. |
| **محدوده نمایش ۱۴ اثر** | **نیازمند تصمیم/اصلاح** | متن کامل ۱۲ اثر با `publication_status='draft'` در Reader/API خطای `404` می‌دهد، اما **کاتالوگ استاتیک `CLASSICAL_WORKS`** همچنان کارت/URL معرفی، جست‌وجو و Sitemap این آثار را نمایش می‌دهد. |
| **نسخه Node.js Production** | **مسدودکننده سیاستی** | نسخه `22.23.4` از نظر فنی سازگار است اما `validate-runtime-env.mjs` به دلیل ۶ آسیب‌پذیری امنیتی (CVE) آن را مسدود می‌کند؛ ارتقای Patch به `22.23.5` پیشنهاد می‌شود. |
| **Commit و Freeze کد** | **در انتظار تأیید** | ۳۲۶ قلم تغییر Commit نشده دسته‌بندی شده‌اند؛ پس از تأیید شما، Commit تمیز بدون فایل‌های موقت/QC محلی انجام می‌شود. |

---

## ۱. بررسی و دسته‌بندی تمام تغییرات Commit نشده Git

در `git status --porcelain` مجموعاً **۳۲۶ مورد** وجود دارد (۳۲۵ مورد قبلی + `docs/production-release-preflight.md`). **صفر فایل حساس** (`.env`، کلیدها، بکاپ‌ها یا `.local-upload-metadata`) در لیست Commit نیستند.

### الف) جدول تفکیک فایل‌ها (آماده Commit در برابر موارد غیرانتشاری)

| دسته | تعداد | تکلیف پیشنهادی | مسیرهای کلیدی |
| :--- | ---: | :--- | :--- |
| **۱. هسته قفسه کهن (کد و UI)** | 116 | **آماده Commit** | `app/classics/**`, `app/api/classics/**`, `app/api/admin/classics/**`, `components/classics/**`, `lib/classics/**`, `types/classics/**` |
| **۲. Migrationها و Schema** | 5 | **آماده Commit** | `db/classics.ts`, `drizzle/0082_classics_text_infrastructure.sql`, `drizzle/0083_classics_text_integrity.sql`, `drizzle/0084_story_section_image_captions.sql`, `drizzle/meta/_journal.json` *(+ `migration-manifest.json` تاییدشده)* |
| **۳. سئو، Sitemap، بلاگ و صفحات اصلی** | 45 | **آماده Commit** | حذف `app/sitemap.ts`، افزودن `app/sitemap.xml/`, `app/sitemaps/`, `lib/seo/*`, `lib/blog/*`, `app/robots.ts`, اصلاحات صفحات عمومی |
| **۴. فونت‌های فارسی Self-Hosted** | 12 | **آماده Commit** | `public/fonts/*` (۳۳ فایل، `1.92 MB`), `app/fonts.css`, `lib/settings/fonts.ts`, `lib/settings/fonts.test.ts` |
| **۵. پیکربندی Deploy، Build و امنیت** | 22 | **آماده Commit** | `.nvmrc`, `.env.example`, `.gitignore`, `.dockerignore`, `Dockerfile`, `docker-entrypoint.sh`, `.github/workflows/deploy.yml`, `next.config.ts`, `package.json`, `package-lock.json`, `packages/iranketab-extractor/package-lock.json`, `proxy.ts`, `tsconfig.json`, `eslint.config.mjs`, `scripts/deploy-remote.sh`, `scripts/prune-local-build-artifacts.mjs`, `scripts/run-production-migrations.mjs`, `scripts/validate-runtime-env.mjs`, `lib/admin/*.test.ts` |
| **۶. اسکریپت‌های انتقال و راستی‌آزمایی انتشار** | 7 | **آماده Commit** | `scripts/classics-content-migrate.mjs`, `scripts/classics-media-migrate.mjs`, `scripts/classics-release-*.mjs/mts`, `scripts/classics-text-production-check.cjs` |
| **۷. اسکریپت‌های تولید محتوا/Blender محلی** | ~15 | **خارج از Commit RC** | `scripts/shahnameh-*.py`, `scripts/golestan-*.ts`, `scripts/complete-golestan-local.cjs`, `scripts/export-shahnameh-caption-context.mjs`, `scripts/make-shahnameh-caption-contact-sheet.mjs`, `scripts/save-shahnameh-caption-batch.mjs`, `scripts/inspect-ganjoor-page.mjs`, `scripts/classics-acquire.ts`, `scripts/classics-publish-approved-local.ts` |
| **۸. گزارش‌ها و Checkpointهای QC محلی** | ~104 | **خارج از Commit RC** *(مگر مستندات انتشار)* | `docs/shahnameh-*-qc-checkpoint-*`, `docs/golestan-first-*`, `docs/shahname-v3-batches/` *(فقط `docs/production-release-preflight.md` و `docs/production-release-candidate.md` در صورت تأیید Commit شوند)* |

### ب) بررسی حذف `app/sitemap.ts` و جایگزین آن
- **دلیل حذف:** در Next.js App Router وجود هم‌زمان `app/sitemap.ts` و `app/sitemap.xml/route.ts` روی مسیر `/sitemap.xml` تداخل ایجاد می‌کند.
- **جایگزین کامل و تاییدشده:**
  1. `app/sitemap.xml/route.ts`: خروجی استاندارد `<sitemapindex>` با Cache-Control و Fallback ایمن به `/sitemaps/pages.xml` در صورت خطای دیتابیس.
  2. `app/sitemaps/[name]/route.ts` + `lib/seo/sitemap-service.ts` + `lib/seo/sitemap-xml.ts`: تقسیم نقشه‌سایت به زیرفایل‌های مجزا (صفحات، کتاب‌ها، نویسندگان، مترجمان، ناشران، بلاگ، دسته‌بندی‌ها و قفسه کهن در صورت `CLASSICS_PUBLIC_INDEX="true"`).
  3. `app/classics/sitemap.ts`: نقشه‌سایت اختصاصی `/classics/sitemap.xml`.

### ج) تطابق کامل Migrationها و Manifest
- تعداد فایل‌های SQL در `drizzle/`: **۸۵ فایل** (`0000` تا `0084`).
- تعداد ورودی‌های `drizzle/meta/_journal.json`: **۸۵ ورودی** (۰ فایل مفقود).
- بررسی `migration-manifest.json`: `journalEntries` (`85/85`), `journalSha256`, `migrationFilesSha256`, `latestMigration` (`0084_story_section_image_captions`) و `latestMigrationSha256` **۱۰۰٪ منطبق** هستند. *(توجه: مقدار `releaseCommit` پس از Commit نهایی با `scripts/generate-migration-manifest.mjs` به‌روزرسانی شود.)*

---

## ۲. بررسی ایمنی دیتابیس، سازگاری PostgreSQL 15 و نتیجه Rehearsal

### الف) سازگاری با PostgreSQL 15 و بررسی وابستگی‌ها
- **عملیات روی `public`:** صفر عملیات مخرب، صفر تغییر ستون، صفر `DROP`/`TRUNCATE`/`DELETE`.
- **Sequenceها:** تعداد Sequenceها در Schema `classics` برابر **`0`** است (تمام کلیدهای اصلی از نوع `text` هستند؛ بنابراین هیچ ریسک عدم همگام‌سازی Sequence وجود ندارد).
- **Foreign Keyها:** مجموعاً **۲۳ FK** در `classics` که فقط ۲ مورد آن بین-Schema، Nullable و با `ON DELETE SET NULL` هستند (`literary_worlds.author_reference_id → public.ReferenceItem(id)` و `literary_works.catalog_book_id → public.CatalogBook(id)`).
- **Extension:** فقط `pg_trgm` در `0082` (پشتیبانی کامل در PostgreSQL 15).
- **Constraints & Triggers (`0083`):** قید `original_blocks_shape_check`، کلیدهای خارجی ترکیبی مالکیتی، قید `DEFERRABLE INITIALLY DEFERRED` روی درخت بخش‌ها و ۲ تریگر `work_sections_hierarchy_lock` و `work_sections_no_cycles` — همگی از ویژگی‌های استاندارد PostgreSQL 12+ و کاملاً سازگار با PostgreSQL 15 هستند.
- **جداول مستثنی‌شده:** `classics.page_views`، `classics.contact_messages` و تمام جداول `public.*` هرگز در بسته انتقال قرار نمی‌گیرند.

### ب) نتیجه آزمایش ایزوله Migration و انتقال محتوا (Rehearsal)
روی یک دیتابیس موقت و کاملاً ایزوله (`qafaseh_rc_rehearsal_tmp` با جداول شبیه‌سازی‌شده `public."ReferenceItem"` و `public."CatalogBook"`)، تمام مراحل زیر اجرا و پس از پایان، دیتابیس موقت حذف شد:

1. اجرای `0080` (۳۸ دستور)، `0081` (۸ دستور)، `0082` (۱۹ دستور)، `0083` (۱۱ دستور) و `0084` (۱ دستور) → **همگی موفق (OK)**؛ هر ۲ تریگر `0083` ساخته شدند.
2. استخراج بسته‌های خواندنی از دیتابیس محلی:
   - `shahnameh.json`: حجم **`75.12 MB`** | SHA-256: `00bd37aa8b282d6b60df11d0c90b9796b5a7cdd82a87af32fe73684ce297118b` (`919` بخش، `49,611` بلوک متنی، `49,626` حاشیه، `15` شخصیت، `3` داستان، `15` بخش داستان، `1` دودمان متصل).
   - `golestan.json`: حجم **`2.57 MB`** | SHA-256: `ecdd4734e5bc1c3145440aaae5c82ef296888d48e519f42a5d77d051aac23997` (`300` بخش، `1,992` بلوک متنی).
3. استخراج `baseline-shahnameh-post0084.json` از وضعیت بلافاصله پس از `0084` (برای حل ایمن ردیف Seedشده `0081`).
4. اجرای `shahnameh` و `golestan` در ۳ مرحله `--read-only` → `--dry-run` (Rollback) → `--apply` (Commit) → **۰ خطا، ۰ Conflict**.
5. اجرای مجدد `--read-only` پس از `--apply` → **۱۰۰٪ `skip` (`insert: 0, update: 0, conflict: 0`)** برای هر دو اثر (اثبات **Idempotency**).
6. تأیید دست‌نخوردگی `public."ReferenceItem"`، `public."CatalogBook"` و خالی ماندن `classics.page_views` (`0` رکورد).

---

## ۳. بررسی محدوده انتشار ۱۴ اثر و مخفی‌سازی ۱۲ اثر غیرانتشاری

### وضعیت معماری فعلی (ممیزی دقیق)

| سطح دسترسی | اگر ۱۲ اثر دیگر در دیتابیس با `publication_status = 'draft'` منتقل شوند | وضعیت تطابق با خواسته شما |
| :--- | :--- | :---: |
| **متن کامل (`/classics/works/[slug]/read/...`)** | از طریق `publicEditionPredicate` در `lib/classics/text/store.ts` مسدود شده و **HTTP 404** برمی‌گرداند. | **تأمین شده** |
| **جست‌وجوی متن (`/classics/works/[slug]/text-search`)** | مسدود شده و **HTTP 404** برمی‌گرداند. | **تأمین شده** |
| **API خوانش (`/api/classics/reading/[slug]`)** | مسدود شده و **HTTP 404** با هدر `private, no-store` برمی‌گرداند. | **تأمین شده** |
| **URL مستقیم صفحه اثر (`/classics/works/[slug]`)** | از آرایه استاتیک `CLASSICAL_WORKS` در `lib/classics/catalog/works.ts` می‌خواند و **HTTP 200** (صفحه معرفی «به‌زودی/در برنامه» بدون دکمه مطالعه متن) برمی‌گرداند. | **نیازمند اصلاح** |
| **Sitemap (`/classics/sitemap.xml`)** | در `app/classics/sitemap.ts` (خط ۳۴) تمام ۳۱ اثر `CLASSICAL_WORKS` را لیست می‌کند. | **نیازمند اصلاح** |
| **جست‌وجوی کاتالوگ (`/classics/search`)** | `resolveClassicalSearch` تمام ۳۱ اثر `CLASSICAL_WORKS` را در حافظه جست‌وجو می‌کند. | **نیازمند اصلاح** |
| **صفحات عمومی (`/classics`, `/classics/works`, `/classics/categories/[slug]`, `/classics/authors/[slug]`)** | کارت تمام آثار `CLASSICAL_WORKS` را نمایش می‌دهند. | **نیازمند اصلاح** |

### راهکار پیشنهادی (بدون اعمال تغییر پیش از تأیید شما)
برای این‌که **هر ۱۴ اثر** به دیتابیس Production منتقل شوند (۱۲ اثر با `publication_status = 'draft'` در زمان Import) و **همزمان** ۱۲ اثر دیگر از طریق URL مستقیم، API، Sitemap، جست‌وجو و صفحات عمومی **کاملاً مخفی** باشند:
1. **فیلتر متمرکز در لایه کاتالوگ (`lib/classics/catalog/`):** افزودن یک متغیر محیطی اختیاری مانند `CLASSICS_VISIBLE_WORK_SLUGS="shahnameh,golestan"` (یا خواندن slugهای `published` از دیتابیس) و اعمال آن در `getVisibleClassicalWorks()` به‌طوری‌که:
   - `getWorkBySlug(slug)` در صفحه `/classics/works/[slug]` برای آثار خارج از لیست مجاز `notFound()` (**404**) برگرداند.
   - `app/classics/sitemap.ts` فقط آثار مجاز را در Sitemap قرار دهد.
   - `lib/classics/catalog/search.ts` و صفحات `/classics`، `/classics/works`، `/classics/categories/[slug]` و `/classics/authors/[slug]` فقط آثار مجاز را نمایش دهند.
2. **مزیت عملیاتی:** هر زمان در آینده بخواهید مثلاً «بوستان» یا «دیوان حافظ» را عمومی کنید، بدون نیاز به انتقال مجدد دیتابیس، تنها وضعیت `publication_status` آن در دیتابیس را `published` کرده و slug آن را به لیست مجاز اضافه می‌کنید.

*(تغییر پیشنهادی بالا خارج از محدوده Read-Only این مرحله است و تنها پس از تأیید صریح شما اعمال خواهد شد.)*

---

## ۴. آماده‌سازی رسانه‌ها و Manifest کامل

### الف) آمار دقیق Manifest تولیدشده و راستی‌آزمایی‌شده
- **Manifest رسانه‌های قفسه کهن (`media.json` — خروجی `scripts/classics-media-migrate.mjs manifest`):**
  - **تعداد کل فایل‌های تاییدشده:** **`1,266` فایل** | **حجم کل:** **`441,852,230` بایت (`421.38 MB`)**
  - **SHA-256 کل Manifest:** `232af2ea48845816adaf73c752dd0e469f5cc2eb418a43882b745408f1c989a8`
  - **فایل‌های مفقود (`missing`):** **`0`** (تمام فایل‌های ارجاع‌شده در دیتابیس و کد موجودند!)
  - **تفکیک محل ذخیره:**
    - `store: "public"` (Gitignored — جهت Stage روی سرور): **`1,240` فایل** با حجم **`359.76 MB`** (`public/classics/artwork/*` و `public/classics/shahnameh-hero/*` و `public/classics/ferdowsi-assets/*`).
    - `store: "s3"` (رسانه‌های Legacy فردوسی): **`26` فایل** با حجم **`61.62 MB`** (از مجموع ۲۸ فایل `67.05 MB` موجود در `public/uploads/classics/ferdowsi/source/uploads/` با کلید S3 `classics/ferdowsi/source/uploads/...`).
  - **Fallbackهای شناخته‌شده (`fallbacks`):** **`6` کلید قدیمی** (همگی در `lib/classics/ferdowsi/image-fallback.ts` به `/classics/ferdowsi-assets/image-unavailable.svg` نگاشت شده‌اند).
  - **لینک‌های خارجی (`external`):** **`10` فایل PDF مرجع پژوهشی** (منابع علمی در متن؛ تصویر نیستند).
  - **فایل‌های بدون ارجاع روی دیسک (`unreferenced`):** **`52` فایل** (در بسته انتقال گنجانده نمی‌شوند تا حجم بسته اضافه نشود).
- **Manifest فونت‌های فارسی (`fonts-manifest.json`):**
  - **تعداد فایل:** **`33` فایل** | **حجم کل:** **`1.92 MB`** | **SHA-256:** `288fde625793eea60b28162a23eea8e1574afb446a84e245fc04c12dedf907b5` (همراه کد در Git قرار می‌گیرد).
- **راستی‌آزمایی محتوای متنی و بنرها (`scripts/classics-release-plan.mts`):**
  - شاهنامه: `857` بنر و `857` کپشن (تطابق ۱۰۰٪).
  - گلستان: `291` بخش خواندنی در کد و `291` بخش در دیتابیس (`mismatched: []`، `metadataDifferences: []`).

### ب) ساختار بسته انتقال مستقل و قابل اعتبارسنجی (Transfer Bundle)
```text
qafaseh-rc-<GIT_SHA>/
├── CHECKSUMS.sha256
├── migration-manifest.json              # 85 migrations (0000..0084)
├── content/
│   ├── shahnameh.json                   # 75.12 MB (SHA-256 verified)
│   ├── golestan.json                    # 2.57 MB  (SHA-256 verified)
│   └── [12-other-works-draft.json]      # اختیاری: در صورت تأیید انتقال ۱۴ اثر با وضعیت draft
└── media/
    ├── media.json                       # 1,266 files, 421.38 MB (SHA-256: 232af2ea...)
    ├── fonts-manifest.json              # 33 files, 1.92 MB (SHA-256: 288fde62...)
    ├── ready                            # حاوی دقیقاً SHA-256 فایل media.json
    ├── public/                          # 1,240 فایل (359.76 MB) جهت Stage در releases/<SHA>/public/
    └── legacy-s3/uploads/               # 26 فایل (61.62 MB) جهت آپلود به S3 با پرچم --s3
```

---

## ۵. بررسی زیرساخت انتشار و طراحی محیط Staging

### الف) بررسی دقیق الزام Node.js `22.23.5` در برابر `22.23.4`
- **دلیل دقیق الزام `22.23.5`:** طبق مستند امنیتی پروژه (`qafaseh-classics-implementation/40-SECURITY-QA-PRODUCTION-READINESS.md`)، نسخه **`22.23.5`** (منتشرشده در `2026-11-11`) یک **نسخه اصلاحیه امنیتی رسمی (November 2026 Security Release)** است که **۶ آسیب‌پذیری** شاخه 22.x (`CVE-2026-123864`, `CVE-2026-123865`, `CVE-2026-123866`, `CVE-2026-123872`, `CVE-2026-123871`, `CVE-2026-123877` مرتبط با TLS، HTTP/2 و proxy-agent) را برطرف می‌کند.
- **آیا `22.23.4` واقعاً ناسازگار است؟**
  - **از نظر فنی/API:** **خیر**؛ هیچ API جدیدی در `22.23.5` وجود ندارد که کد قفسه یا Next.js `16.4.5` به آن وابسته باشد و اجرای محلی روی `22.20.0` نیز بدون مشکل انجام شد.
  - **از نظر سیاستی/اسکریپت Deploy:** **بله (عمداً مسدود می‌شود)**؛ `scripts/deploy-remote.sh` پیش از ری‌استارت PM2 فایل `scripts/validate-runtime-env.mjs` را اجرا می‌کند که `22.23.4` را با خطا رد کرده و Deploy را متوقف می‌کند (بدون آسیب به سرویس فعلی).
- **توصیه:** ارتقای Patch نسخه Node کاربر `deployer` از `22.23.4` به **`22.23.5`** (یا جدیدتر در شاخه `22.x`) پیش از Deploy — کم‌ریسک‌ترین و ایمن‌ترین گزینه بدون دستکاری گیت‌های امنیتی کد است.

### ب) ممیزی `.github/workflows/deploy.yml` و `scripts/deploy-remote.sh`
1. **Build خارج از سرور:** کل `npm ci`، تست‌ها، `npm run build` و ساخت `standalone.tar.gz` روی Runner گیت‌هاب (`ubuntu-latest`) انجام می‌شود و هیچ Build سنگینی روی سرور Production اجرا نمی‌شود.
2. **عدم اجرای خودکار Migration:** مسیر PM2 Standalone (`deploy.yml` + `deploy-remote.sh`) **به‌صورت عمدی Migration دیتابیس را خودکار اجرا نمی‌کند** (اجرای خودکار Migration فقط در `Dockerfile`/`docker-entrypoint.sh` است). بنابراین اجرای Migration (`0080`..`0084`) و انتقال محتوا باید به‌عنوان گام کنترل‌شده پیش از اجرای `deploy.yml` انجام شود.
3. **جایگزینی اتمیک، Restart و Rollback خودکار:** `deploy-remote.sh` آرشیو را در `.next/standalone.new.XXXXXX` باز می‌کند، `shared/.env.local` را با مجوز `0600` کپی می‌کند، `validate-runtime-env.mjs` را پیش از توقف PM2 اجرا می‌کند، نسخه قبلی را به `.next/standalone.old.XXXXXX` منتقل می‌کند، PM2 (`qafaseman`) را ری‌استارت کرده و تا ۲۰ ثانیه `http://127.0.0.1:3001/api/health` را بررسی می‌کند. در صورت هرگونه خطا، تابع `cleanup()` به‌صورت خودکار نسخه قبلی را برمی‌گرداند و PM2 را بالا می‌آورد.

### ج) برنامه محیط Staging کاملاً ایزوله
| مؤلفه Staging | تنظیمات ایزوله |
| :--- | :--- |
| **مسیر فایل** | `/opt/sites/qafaseman-staging` (کاملاً جدا از `/opt/sites/qafaseman`) |
| **پورت و PM2** | پورت `127.0.0.1:3002` (فقط Loopback یا پشت Basic Auth) و نام PM2: `qafaseman-staging` |
| **دیتابیس** | دیتابیس مجزا `ghafaseh_staging` (کلون‌شده از بکاپ `ghafaseh_db` با `pg_restore` در پورت `5433` یا سرور مجزا) |
| **غیرفعالسازی Jobها و سرویس‌های خارجی** | `IRANKETAB_DISCOVERY_WORKER_ENABLED="false"`، `CLASSICS_PUBLIC_INDEX="false"`، حذف/جایگزینی کلیدهای SMTP و SMS با مقدار خالی/سندباکس، عدم استفاده از کلید نوشتاری S3 Production (فقط Read-Only یا Bucket مجزای Staging) |
| **تست خودکار Staging** | اجرای `scripts/classics-release-smoke.mjs http://127.0.0.1:3002 <media.json> open` برای بررسی تمام مسیرها، APIها، Sitemap، تصاویر با SHA-256 و حالت مطالعه |

---

## ۶. نتایج کامل کنترل کیفیت (QA Results)

| آزمون | دستور / ابزار | نتیجه | جزئیات و پوشش |
| :--- | :--- | :---: | :--- |
| **TypeScript** | `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0` خطا |
| **ESLint** | `npm run lint` | **PASS** | `0` خطا، `4` هشدار غیرمسدودکننده (مربوط به `react-hook-form` و فایل‌های قبلی) |
| **تست‌های جامع کتابخانه** | `npm test` (`tsx --test lib/**/*.test.ts`) | **PASS** | **`474` تست:** `453` قبول، **`0` خطا**، `21` ردشده (وابسته به DB زنده) — پوشش کامل: احراز هویت، کتابخانه شخصی، کاتالوگ، مجله/بلاگ، شاهنامه، گلستان، حالت مطالعه، تصاویر، SEO/Sitemap، API، ایمپورتر و فونت‌ها |
| **تست‌های امنیت و دسترسی** | `npm run test:security` | **PASS** | **`22` تست:** `19` قبول، **`0` خطا**، `3` ردشده (وابسته به DB زنده) — پوشش Origin/CSRF، JWT، bcrypt، Rate Limit، IP، OTP و سقف حجم Body |
| **Production Build (Standalone)** | `npm run build` + `postbuild` | **PASS** | موفق در `1m40s` (Next.js `16.4.5` Turbopack، `178` صفحه استاتیک، `37,544` ورودی trace خصوصی پاک‌سازی شد، `standalonePrivateDirectoriesAbsent: true`) |
| **ممیزی آسیب‌پذیری بسته‌ها** | `npm audit --omit=dev --audit-level=high` | **PASS** | `0` آسیب‌پذیری High/Critical (`4` مورد Moderate در وابستگی غیرمستقیم `css-what`/`cheerio`) |
| **تست ایمنی انتقال رسانه** | `node scripts/classics-release-media-check.mjs` | **PASS** | ۸/۸ مورد موفق (`dry run`, `filesystem and S3 key`, `resume`, `SHA-256`, `conflict`, `conditional replace`, `tamper rejection`, `stale lease`) |
| **تست یکپارچگی محتوا و بنرها** | `npx tsx scripts/classics-release-plan.mts` | **PASS** | شاهنامه `857/857` بنر و کپشن؛ گلستان `291/291` بخش با `mismatched: []` و `metadataDifferences: []` |
| **Rehearsal دیتابیس ایزوله** | `0080`..`0084` + `classics-content-migrate.mjs` | **PASS** | `shahnameh` + `golestan` با `--read-only`، `--dry-run`، `--apply` و آزمون Idempotency (`100% skip`) موفق |

---

## ۷. موارد مسدودکننده باقی‌مانده و دستورالعمل Rollback

### موارد مسدودکننده پیش از اجرای نهایی
1. **تأیید و اجرای Commit تمیز RC:** انتخاب فایل‌های دسته‌های ۱ تا ۶ جدول بخش ۱ (بدون فایل‌های موقت/QC محلی) و به‌روزرسانی `releaseCommit` در `migration-manifest.json`.
2. **تصمیم‌گیری درباره مخفی‌سازی ۱۲ اثر دیگر:** آیا فیلتر کاتالوگ/Sitemap/جست‌وجو (`CLASSICS_VISIBLE_WORK_SLUGS="shahnameh,golestan"`) به RC اضافه شود تا ۱۲ اثر دیگر در هیچ صفحه/URL/Sitemap دیده نشوند؟
3. **ارتقای Node.js سرور Production:** ارتقای کاربر `deployer` از `22.23.4` به **`22.23.5`**.
4. **پیش‌نیاز `pg_trgm` در `ghafaseh_db`:** اطمینان از نصب اکستنشن `pg_trgm` یا تنظیم `MIGRATION_DATABASE_URL` پیش از اجرای `0080`..`0084`.
5. **اجرای Stage رسانه و S3:** آپلود ۲۶ فایل legacy به S3 و Stage کردن ۱,۲۴۰ فایل `public` در `/opt/sites/qafaseman/releases/<SHA>/`.

### دستورالعمل Rollback سریع و ایمن
1. **Rollback فوری اپلیکیشن (< ۱ دقیقه، بدون دستکاری دیتابیس):**
   ```bash
   sudo -u deployer -H pm2 stop qafaseman
   mv /opt/sites/qafaseman/.next/standalone /opt/sites/qafaseman/.next/standalone.failed.$(date +%s)
   mv /opt/sites/qafaseman/.next/standalone.old.<XXXXXX> /opt/sites/qafaseman/.next/standalone
   sudo -u deployer -H env PORT=3001 HOSTNAME=0.0.0.0 pm2 restart qafaseman --update-env
   curl -fsS http://127.0.0.1:3001/api/health
   ```
   *(چون Schema `public` هیچ تغییری نکرده، نسخه قبلی `628de73` بلافاصله و بدون هیچ ناسازگاری بالا می‌آید.)*
2. **غیرفعالسازی آنی بدون تغییر کد (Kill Switch):** تنظیم `CLASSICS_ENABLED="false"` و `CLASSICS_GOLESTAN_EDITORIAL_PUBLIC="false"` در `/opt/sites/qafaseman/shared/.env.local` و ری‌استارت PM2.
3. **Rollback دیتابیس (فقط در صورت تصمیم قطعی و پس از Rollback کد):** بدون بازنویسی داده‌های کاربران در `public`، صرفاً `DROP SCHEMA classics CASCADE;` و حذف ۵ رکورد `0080`..`0084` از `drizzle.__drizzle_migrations`.
