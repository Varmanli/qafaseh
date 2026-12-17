# گزارش جامع آمادگی انتشار نسخه جدید قفسه به Production (Preflight Report)

> **وضعیت اجرا:** صرفاً بررسی، تحلیل و برنامه‌ریزی (Read-Only) — هیچ تغییری روی Production، دیتابیس، Git یا فایل‌های محلی اعمال نشده است.
> **مخزن بررسی‌شده:** `c:\Users\amirhosein\Desktop\Project\multi-project-deploy\ghafaseh`
> **مقصد Production:** `/opt/sites/qafaseman` | Branch: `master` | Commit فعلی: `628de73` | PM2: `qafaseman` | User: `deployer` | Port: `3001`
> **دیتابیس Production:** PostgreSQL 15 (`postgres-clean` / `ghafaseh_db` / Port `5433` / حجم فعلی: `2417 MB` / Migrationهای اعمال‌شده: `80` تا فایل `0079`)

---

## خلاصه اجرایی (Executive Summary)

نسخه جدید قفسه شامل **قفسه کهن (`classics`)**، زیرساخت متن کامل آثار کلاسیک (۱۴ اثر در دیتابیس محلی شامل **شاهنامه فردوسی** و **گلستان سعدی** و ۱۲ اثر کلاسیک دیگر)، بهبودهای سئو/نقشه‌سایت، فونت‌های فارسی self-hosted، و ارتقاهای امنیتی و زیرساختی (Next.js `16.4.5` و Node.js `22.23.5`) است.

### نکات کلیدی
1. **ایزوله‌سازی کامل دیتابیس:** تمام تغییرات Schema در نسخه جدید به‌صورت **۱۰۰٪ افزایشی (Additive)** و در یک PostgreSQL Schema مجزا به نام **`classics`** تعریف شده‌اند. هیچ جدولی در Schema `public` تغییر ساختار نمی‌دهد و هیچ داده کاربری Production (`User`, `Account`, `Book`, `CatalogBook`, `BookEdition`, `ReferenceItem`, `BlogPost`, `Activity`, `AnalyticsPageView`) در معرض حذف یا بازنویسی قرار نمی‌گیرد.
2. **زیرساخت آماده برای انتقال انتخابی:** در مخزن محلی، دو ابزار حرفه‌ای و Idempotent در مسیر `scripts/classics-content-migrate.mjs` و `scripts/classics-media-migrate.mjs` از قبل پیاده‌سازی شده‌اند که امکان انتقال انتخابی محتوا و رسانه را بدون جایگزینی دیتابیس Production فراهم می‌کنند.
3. **موارد مسدودکننده (Blockers) قبل از انتشار:** کد محلی در حال حاضر روی شاخه `codex/classics-integration` با **۳۲۵ تغییر Commit نشده** (از جمله ۳ فایل Migration جدید `0082` تا `0084` و اسکریپت‌های انتقال) قرار دارد و روی سرور Production نیز پیش‌نیازهای **نسخه Node.js (`>= 22.23.5`)**، **اکستنشن `pg_trgm`**، **آپلود رسانه‌های قدیمی فردوسی به S3** و **Stage کردن فایل‌های Gitignore شده `public/classics/*`** باید پیش از Deploy بررسی و آماده شوند.

---

## موارد مسدودکننده انتشار (Release Blockers)

پیش از اجرای واقعی انتشار، تمام موارد زیر باید برطرف شوند:

| اولویت | مورد مسدودکننده | توضیح و اثر | اقدام لازم |
| :--- | :--- | :--- | :--- |
| **B1 (بحرانی)** | **تغییرات Commit نشده و شاخه غیرهمگام با `master`** | ۳۲۵ تغییر Commit نشده (شامل `0082`, `0083`, `0084`، `_journal.json`، اسکریپت‌های انتقال و تغییرات کد) روی `codex/classics-integration` قرار دارند و روی `master` نیستند. | پاک‌سازی فایل‌های موقت/گزارش‌های محلی، Commit منظم، Merge/PR به `master` و ایجاد Release Tag. |
| **B2 (بحرانی)** | **الزام نسخه Node.js `>= 22.23.5` روی سرور Production** | اسکریپت `scripts/deploy-remote.sh` پیش از ری‌استارت PM2 فایل `scripts/validate-runtime-env.mjs` را با کاربر `deployer` اجرا می‌کند که در صورت نبود Node `22.23.5+` (در شاخه `22.x`) انتشار را متوقف می‌کند. | بررسی `sudo -u deployer node -v` و ارتقا به `22.23.5+` پیش از Deploy. |
| **B3 (بحرانی)** | **اکستنشن `pg_trgm` و سطح دسترسی Migration** | فایل `0082_classics_text_infrastructure.sql` دستور `CREATE EXTENSION IF NOT EXISTS pg_trgm;` را اجرا می‌کند. اگر کاربر `DATABASE_URL` سوپریوزر نباشد و اکستنشن از قبل نصب نباشد، Migration شکست می‌خورد. | بررسی نصب بودن `pg_trgm` در `ghafaseh_db` یا تنظیم `MIGRATION_DATABASE_URL` با نقش مالک/سوپریوزر، یا اجرای دستی `CREATE EXTENSION IF NOT EXISTS pg_trgm;` پیش از Migration. |
| **B4 (بحرانی)** | **محدودیت Gitignore برای رسانه‌های `public/classics/*`** | مسیرهای `public/classics/artwork/` (۳۵۸.۵۴ MB) و `public/classics/shahnameh-hero/` (۱۲.۸۷ MB) در `.gitignore` هستند و از طریق Git به CI نمی‌رسند. | اجرای فرآیند Stage رسانه در `/opt/sites/qafaseman/releases/<SHA>/` مطابق `.github/workflows/deploy.yml` همراه با `media.json` و فایل `ready`. |
| **B5 (بالا)** | **سرو کردن تصاویر فردوسی از S3 در Production** | در محیط `NODE_ENV=production` درایور آپلود به‌صورت اجباری `s3` است و مسیر `/classics/ferdowsi/uploads/*` فایل‌ها را از کلید `classics/ferdowsi/source/uploads/*` در S3 می‌خواند (۲۸ فایل محلی در `public/uploads/classics/ferdowsi/source/uploads`). | انتقال ۲۸ فایل legacy به S3 با `scripts/classics-media-migrate.mjs --s3 --apply` پیش از باز شدن ترافیک. |
| **B6 (بالا)** | **تولید `migration-manifest.json`** | `scripts/run-production-migrations.mjs` وجود و تطابق SHA-256 فایل `migration-manifest.json` را با `drizzle/meta/_journal.json` و فایل‌های SQL الزام می‌کند. | اطمینان از تولید دقیق `migration-manifest.json` برای ۸۵ Migration (`0000` تا `0084`) در بسته انتشار. |
| **B7 (متوسط)** | **تصمیم محدوده آثار انتقالی (۲ اثر یا ۱۴ اثر)** | دیتابیس محلی شامل **۱۴ اثر منتشرشده** است، اما `scripts/classics-release-plan.mts` به‌طور پیش‌فرض فقط `shahnameh` و `golestan` را در بسته قرار می‌دهد. | تعیین تکلیف نهایی محصول: آیا فقط `shahnameh` + `golestan` منتقل شوند یا هر ۱۴ اثر کلاسیک موجود در دیتابیس محلی؟ |

---

## ۱. وضعیت کامل Git و تفاوت نسخه محلی با Production

- **Remote:** `origin -> https://github.com/Varmanli/qafaseh.git`
- **شاخه Production:** `master` روی کامیت `628de73` (`feat(auth): allow temporary phone signup without OTP`)
- **شاخه فعال محلی:** `codex/classics-integration` روی کامیت `5c972d6`
- **تعداد کامیت جلوتر از Production (`628de73..HEAD`):** **۸ کامیت**
- **Stash:** خالی (۰ مورد)

### فهرست ۸ کامیت بین `628de73` تا `HEAD`
| Commit | تاریخ | پیام کامیت |
| :--- | :--- | :--- |
| `39890a1` | 2026-11-27 | `feat(classics): integrate Ferdowsi world with host data and services` |
| `94ca9bd` | 2026-11-27 | `docs(classics): record recovery, enabled regression and remaining blockers` |
| `4b27f6d` | 2026-11-27 | `fix(classics): preserve missing media layout and verify rollback replay` |
| `308e3cc` | 2026-11-27 | `docs(classics): accept media known issues and record verified rollback` |
| `d13f326` | 2026-11-27 | `docs(classics): hand off manual visual acceptance to product owner` |
| `8453ccf` | 2026-11-27 | `feat(classics): unify platform branding, account navigation and shared UX` |
| `7b79558` | 2026-11-27 | `fix(build): exclude private runtime traces before standalone assembly` |
| `5c972d6` | 2026-11-27 | `docs(classics): record phase 3.5 verification and manual UX handoff` |

### وضعیت تغییرات Commit نشده (Working Tree)
- **کل اقلام `git status --porcelain`:** **۳۲۵ مورد**
  - **Staged:** `0`
  - **Unstaged Modified:** `109` فایل
  - **Unstaged Deleted:** `1` فایل (`app/sitemap.ts` — جایگزین‌شده با `app/sitemap.xml/` و `app/sitemaps/`)
  - **Untracked:** `215` مسیر (فایل و پوشه)
- **آمار Diff فایل‌های Tracked:**
  - `628de73..HEAD`: تغییر در **۲۳۹ فایل** (`+62,379` / `-3` خط)
  - `628de73..WORKTREE` (بدون احتساب ۲۱۵ مورد Untracked): تغییر در **۲۹۴ فایل** (`+62,831` / `-1,520` خط)
- **نکته مهم:** فایل‌های Migration جدید `0082`، `0083` و `0084`، فونت‌های `public/fonts/*`، اسکریپت‌های انتقال `scripts/classics-*`، پوشه `app/sitemap.xml/` و بسیاری از صفحات/کامپوننت‌های قفسه کهن و گلستان در زمره فایل‌های **Untracked** هستند و قبل از ساخت Release باید Commit شوند. همچنین ده‌ها فایل checkpoint/audit محلی در `docs/shahnameh-*-qc-checkpoint-*` نباید در بسته نهایی تولیدی یا حداقل در تاریخچه Production آلودگی ایجاد کنند.

---

## ۲. تحلیل Migrationهای جدید پس از Production (`0079`)

در Production تا فایل `0079_blog_category_covers.sql` (مجموعاً **۸۰ Migration** از `0000` تا `0079`) اعمال شده است. در نسخه جدید **۵ فایل Migration جدید** اضافه شده است که تعداد کل را به **۸۵** می‌رساند:

| ردیف | فایل Migration | وضعیت در Git | خلاصه عملیات SQL |
| :--- | :--- | :--- | :--- |
| `80` | `drizzle/0080_classics_integration.sql` | Committed | ایجاد Schema `classics`، ایجاد ۸ نوع `ENUM`، ایجاد ۱۴ جدول پایه (`characters`, `character_relations`, `relationships`, `lineages`, `stories`, `story_sections`, `story_scenes`, `story_characters`, `verses`, `media`, `contact_messages`, `site_settings`, `home_hero_slides`, `page_views`) به همراه FKها و ۴ Unique Index. |
| `81` | `drizzle/0081_classics_worlds.sql` | Committed | ایجاد جدول‌های `literary_worlds` و `literary_works` (با ۲ FK قابل-Null به `public."ReferenceItem"` و `public."CatalogBook"` با `ON DELETE SET NULL`)، درج ۲ رکورد seed (`ferdowsi` و `shahnameh`)، افزودن ستون `work_id` با مقدار پیش‌فرض `'shahnameh'` به `characters` و `stories` و ساخت ایندکس آن‌ها. |
| `82` | `drizzle/0082_classics_text_infrastructure.sql` | **Untracked** | اجرای `CREATE EXTENSION IF NOT EXISTS pg_trgm;`، افزودن ستون‌های متادیتا به `literary_works`، به‌روزرسانی ردیف `shahnameh`، ایجاد ۴ جدول متن کامل آثار (`work_editions`, `work_sections`, `original_text_blocks`, `text_block_annotations`)، ساخت Unique Indexها و ایندکس‌های `GIN (gin_trgm_ops)` برای جست‌وجوی فارسی. |
| `83` | `drizzle/0083_classics_text_integrity.sql` | **Untracked** | افزودن ۳ Unique Index ترکیبی، ۳ Foreign Key مالکیتی/سلسله‌مراتبی (از جمله `work_sections_parent_edition_fk` به‌صورت `DEFERRABLE INITIALLY DEFERRED`)، قید `CHECK` (`original_blocks_shape_check`) و ۲ تابع/تریگر PL/pgSQL (`lock_section_hierarchy` و `check_section_hierarchy`) برای جلوگیری از حلقه در درخت بخش‌ها. |
| `84` | `drizzle/0084_story_section_image_captions.sql` | **Untracked** | افزودن ۳ ستون اختیاری به `classics.story_sections`: `image_title (text)`، `image_caption (text)` و `reading_images (jsonb)`. |

*(نکته محلی: در دیتابیس محلی تعداد `drizzle.__drizzle_migrations` برابر ۸۳ رکورد بود، که نشان می‌دهد آخرین تغییرات محلی به‌صورت دستی یا خارج از ledger اعمال شده‌اند؛ اما در Production باید دقیقاً ۵ Migration از `0080` تا `0084` از طریق Drizzle و `run-production-migrations.mjs` ثبت شوند تا ledger از ۸۰ به ۸۵ برسد.)*

---

## ۳. تغییرات Schema و وابستگی‌های دیتابیس

- فایل `db/schema.ts` فقط یک خط اضافه کرده است: `export * from "./classics";`.
- فایل جدید `db/classics.ts` کل مدل داده قفسه کهن را تحت `pgSchema("classics")` تعریف می‌کند.
- **وابستگی‌های بین-Schema (Cross-Schema Dependencies):**
  1. `classics.literary_worlds.author_reference_id` → `public."ReferenceItem"(id)` (`ON DELETE SET NULL`, Nullable)
  2. `classics.literary_works.catalog_book_id` → `public."CatalogBook"(id)` (`ON DELETE SET NULL`, Nullable)
  - در دیتابیس محلی مقدار هر دو ستون فعلاً `NULL` است (`worlds_with_ref: 0`, `works_with_catalog: 0`)؛ بنابراین هیچ وابستگی سختی به شناسه‌های `ReferenceItem` یا `CatalogBook` در Production هنگام انتقال اولیه وجود ندارد.
- **وابستگی به Extension:** `pg_trgm` (در محلی نسخه `1.6` نصب است) برای ایندکس‌های `work_sections_normalized_title_trgm_idx` و `original_text_blocks_normalized_trgm_idx`.

---

## ۴ و ۵. تمام جدول‌های مرتبط با قفسه کهن و آمار دقیق رکوردها در دیتابیس محلی

مجموع حجم کل Schema `classics` در دیتابیس محلی (شامل داده‌ها، TOAST و ایندکس‌های GIN/B-Tree): **`184.09 MB`**.

### الف) آمار تمام ۲۰ جدول Schema `classics`

| نام جدول (`classics.*`) | دسته | تعداد رکورد محلی | حجم (MB) | آیا باید به Production منتقل شود؟ |
| :--- | :--- | ---: | ---: | :--- |
| `literary_worlds` | محتوای قفسه کهن | 12 | 0.05 | **بله** (متناسب با آثار انتخابی) |
| `literary_works` | محتوای قفسه کهن | 14 | 0.05 | **بله** (متناسب با آثار انتخابی) |
| `work_editions` | متن کامل آثار | 14 | 0.09 | **بله** |
| `work_sections` | متن کامل آثار | 4,383 | 11.52 | **بله** |
| `original_text_blocks` | متن کامل آثار | 123,543 | 124.05 | **بله** |
| `text_block_annotations` | شرح و معنی ابیات | 49,626 | 47.81 | **بله** (همگی مربوط به `shahnameh`) |
| `lineages` | دنیای فردوسی | 4 | 0.03 | **بله** |
| `characters` | دنیای فردوسی | 15 | 0.12 | **بله** |
| `character_relations` | دنیای فردوسی | 17 | 0.03 | **بله** |
| `relationships` | دنیای فردوسی | 2 | 0.03 | **بله** |
| `stories` | داستان‌های فردوسی | 3 | 0.06 | **بله** |
| `story_sections` | بخش‌های داستان فردوسی | 15 | 0.07 | **بله** |
| `story_characters` | شخصیت‌های داستان فردوسی | 5 | 0.03 | **بله** |
| `story_scenes` | صحنه‌های داستان فردوسی | 0 | 0.02 | بله (فعلاً خالی) |
| `verses` | ابیات داستان فردوسی | 0 | 0.02 | بله (فعلاً خالی) |
| `home_hero_slides` | تنظیمات UI فردوسی | 0 | 0.02 | خیر (فعلاً خالی) |
| `media` | متادیتای رسانه | 0 | 0.02 | خیر (فعلاً خالی) |
| `site_settings` | تنظیمات قفسه کهن | 0 | 0.02 | خیر (فعلاً خالی) |
| `contact_messages` | داده عملیاتی کاربران | 0 | 0.02 | **خیر (هرگز منتقل نشود)** |
| `page_views` | آمار بازدید محلی | 2 | 0.05 | **خیر (داده تست محلی است)** |
| **مجموع کل** | **۲۰ جدول** | **177,655** | **184.09** | — |

### ب) تفکیک دقیق رکوردها به ازای هر اثر (`work_id`) در دیتابیس محلی

| اثر (`work_id`) | جهان (`world_id`) | وضعیت | `work_editions` | `work_sections` | `original_text_blocks` | `text_block_annotations` | سایر جداول |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| **`shahnameh`** (شاهنامه) | `ferdowsi` | `published` | 1 | 919 | 49,611 | 49,626 *(15 `meaning`, 49,611 `meaning_draft`)* | 15 شخصیت، 4 دودمان، 17+2 رابطه، 3 داستان، 15 بخش داستان، 5 شخصیت داستان |
| **`golestan`** (گلستان) | `saadi` | `published` | 1 | 300 | 1,992 | 0 | متادیتای تحریریه در `work_sections.metadata` + کد `lib/classics/golestan/` |
| `masnavi-manavi` (مثنوی معنوی) | `molana` | `published` | 1 | 979 | 25,637 | 0 | — |
| `vis-va-ramin` (ویس و رامین) | `gorgani` | `published` | 1 | 114 | 9,004 | 0 | — |
| `garshaspnameh` (گرشاسب‌نامه) | `asadi-tusi` | `published` | 1 | 145 | 8,839 | 0 | — |
| `khosrow-va-shirin` (خسرو و شیرین) | `nezami` | `published` | 1 | 122 | 6,339 | 0 | — |
| `haft-peykar` (هفت‌پیکر) | `nezami` | `published` | 1 | 39 | 5,090 | 0 | — |
| `mantiq-al-tayr` (منطق‌الطیر) | `attar` | `published` | 1 | 241 | 4,697 | 0 | — |
| `divan-hafez` (دیوان حافظ) | `hafez` | `published` | 1 | 496 | 4,193 | 0 | — |
| `bustan` (بوستان) | `saadi` | `published` | 1 | 242 | 4,064 | 0 | — |
| `tarikh-beyhaqi` (تاریخ بیهقی) | `beyhaqi` | `published` | 1 | 236 | 2,256 | 0 | — |
| `kalileh-va-demneh` (کلیله و دمنه) | `nasrollah-monshi` | `published` | 1 | 270 | 1,244 | 0 | — |
| `robaiyat-khayyam` (رباعیات خیام) | `khayyam` | `published` | 1 | 179 | 356 | 0 | — |
| `safarnameh-naser-khosrow` | `naser-khosrow` | `published` | 1 | 101 | 221 | 0 | — |

---

## ۶ و ۷. آمار دقیق تصاویر/فایل‌ها و معماری ذخیره‌سازی رسانه

### الف) مسیر، تعداد و حجم دقیق فایل‌های مرتبط با محتوای جدید

| مسیر محلی | تعداد فایل | حجم (MB) | وضعیت در Git | توضیح محتوا |
| :--- | ---: | ---: | :--- | :--- |
| `public/classics/artwork/sections/` | 858 | 261.42 | Gitignored | بنرهای تصویری بخش‌های شاهنامه (`.webp`) |
| `public/classics/artwork/golestan-stories/` | 326 | 84.52 | Gitignored | تصویرسازی‌های حکایت‌های گلستان (`.webp`) |
| `public/classics/artwork/book-covers/` | 39 | 5.03 | Gitignored | جلدهای سنگی آثار کلاسیک |
| `public/classics/artwork/golestan-chapters/` | 16 | 2.03 | Gitignored | تصاویر ابواب هشت‌گانه گلستان |
| `public/classics/artwork/categories/` | 8 | 1.69 | Gitignored | تصاویر دسته‌بندی‌های قفسه کهن |
| `public/classics/artwork/worlds/` | 10 | 1.06 | Gitignored | تصاویر جهان‌های ادبی |
| `public/classics/artwork/sculpture/` | 11 | 0.94 | Gitignored | تصاویر تندیس/نقش‌برجسته |
| `public/classics/artwork/shahnameh-periods/` | 4 | 0.62 | Gitignored | تصاویر دوره‌های شاهنامه |
| `public/classics/artwork/section-banners/` | 3 | 0.54 | Gitignored | بنرهای بخش |
| `public/classics/artwork/authors/` | 2 | 0.28 | Gitignored | پرتره نویسندگان |
| `public/classics/artwork/heroes/` | 1 | 0.25 | Gitignored | تصویر هرو |
| `public/classics/shahnameh-hero/` | 10 | 12.87 | Gitignored | مدل‌های سه‌بعدی `.glb` (`court.glb`, `strata.glb`) و تکسچرهای هرو |
| `public/classics/ferdowsi-assets/` | 7 | 6.02 | Tracked | لوگو، دکمه‌ها و `image-unavailable.svg` |
| **جمع `public/classics/`** | **1,296** | **377.43** | ترکیبی | تفکیک فرمت: `1282` webp (`360.25 MB`), `6` png (`8 MB`), `2` glb (`7.66 MB`), `1` jpg (`1.5 MB`), `4` md, `1` svg |
| `public/uploads/classics/ferdowsi/source/uploads/` | 28 | ~67.05 *(به همراه `new`)* | Gitignored | تصاویر شخصیت‌ها و کاور داستان‌های فردوسی (در Production از S3 سرو می‌شود) |
| `public/uploads/classics/ferdowsi/new/` | 14 | *(در مجموع ۶۷.۰۵ MB بالا)* | Gitignored | آپلودهای جدید محلی |
| `public/fonts/` | 33 | 1.92 | Untracked (باید Commit شود) | فونت‌های فارسی self-hosted (`vazirmatn`, `sahel`, `samim`, `shabnam`, `estedad`, `yekan`, `dastkhat`, `noto-nastaliq-urdu`) |

### ب) محل نگهداری تصاویر در Production
1. **دیتابیس PostgreSQL:** هیچ فایل باینری (BLOB/bytea) در دیتابیس ذخیره نمی‌شود؛ فقط مسیرهای متنی/URL در ستون‌های `avatar_url`, `portrait_image`, `scene_image`, `cover_image` و JSONB نگهداری می‌شوند.
2. **فایل‌سیستم داخل بسته Standalone (`public/classics/*` و `public/fonts/*`):** تمام تصاویر جدید قفسه کهن، بنرهای شاهنامه، تصویرسازی‌های گلستان، مدل‌های ۳بعدی هرو و فونت‌ها از فایل‌سیستم استاتیک داخل `.next/standalone/public/` سرو می‌شوند.
3. **فضای ذخیره‌سازی خارجی S3 (آروان/لیارا):** مطابق `lib/server/upload-storage.ts` و `lib/classics/ferdowsi/server/arvan-storage.ts`، در `NODE_ENV=production` درایور آپلود **همیشه `s3`** است و Fallback محلی خاموش است. مسیر `/classics/ferdowsi/uploads/[...path]` در Production آبجکت‌ها را از کلید `classics/ferdowsi/source/uploads/...` در S3 می‌خواند.
   - در دیتابیس محلی، ۱۵ شخصیت دارای ۱۵ لینک تصویر هستند (۱۳ مسیر `/uploads/...` و ۲ آدرس قدیمی `https://shahname.s3.ir-thr-at1.arvanstorage.ir/uploads/...`) و ۳ داستان دارای ۳ `cover_image` با مسیر `/uploads/...` هستند. ۶ کلید قدیمی که منبعشان موجود نیست، از طریق `lib/classics/ferdowsi/image-fallback.ts` به `/classics/ferdowsi-assets/image-unavailable.svg` هدایت می‌شوند.

---

## ۸. تغییرات غیرمرتبط با قفسه کهن در نسخه جدید

در بررسی Diff از کامیت `628de73`، تغییرات مهم زیر خارج از دامنه `classics` شناسایی شدند که همراه این انتشار به Production می‌روند:

1. **بازطراحی کامل Sitemap و بهبودهای SEO:**
   - حذف `app/sitemap.ts` و جایگزینی آن با ساختار چندبخشی `app/sitemap.xml/` و `app/sitemaps/` (`lib/seo/sitemap-service.ts`, `lib/seo/sitemap-xml.ts`).
   - به‌روزرسانی `app/robots.ts`, `lib/seo/metadata.ts`, `lib/seo/site.ts`, `lib/seo/structured-data.ts` و افزودن تست‌های `lib/seo/seo-audit-fixes.test.ts`.
   - اصلاحات سئو و خوانش در صفحات اصلی: `app/page.tsx`, `app/books/page.tsx`, `app/authors/page.tsx`, `app/translators/page.tsx`, `app/publishers/page.tsx`, `app/explore/page.tsx`, `app/lists/page.tsx`, `app/search/page.tsx`, `app/[username]/page.tsx`, `app/contact/page.tsx`.
2. **فونت‌های فارسی Self-Hosted و تنظیمات ظاهری:**
   - افزودن `app/fonts.css`, `lib/settings/fonts.ts`, `lib/settings/fonts.test.ts` و ۳۳ فایل فونت در `public/fonts/*` به همراه به‌روزرسانی `components/admin/SettingsForm.tsx`, `lib/settings/service.ts` و `app/layout.tsx`.
3. **به‌روزرسانی‌های بلاگ و اعتبارسنجی سئو:**
   - افزودن `lib/blog/seo-validation.ts` و تغییرات در `app/api/admin/blog/*`, `lib/blog/service.ts`, `lib/blog/article-content.ts`, `components/blog/*`.
4. **اصلاحات ایمپورتر ایران‌کتاب و کاتالوگ:**
   - تغییرات کوچک در `lib/importers/iranketab/commit.ts`, `lib/importers/iranketab/reference-profile-input.ts`, `lib/books/import/importer.ts`, `lib/catalog/service.ts`, `lib/book/slug.ts`, `lib/book/public-slug.ts`.
5. **ارتقای بسته‌ها، امنیت و خط لوله Deploy:**
   - ارتقای `next` و `eslint-config-next` از `16.4.3` به `16.4.5`، `nodemailer` به `10.1.4`، `zod` به `4.6.6`، override نسخه `tar` به `^8.1.9`.
   - افزودن بسته‌های جدید برای هرو ۳بعدی و رندر محتوا: `three`, `@react-three/fiber`, `@react-three/drei`, `html-react-parser`, `jspdf`, `yet-another-react-lightbox` و اکستنشن‌های Tiptap.
   - افزودن `scripts/validate-runtime-env.mjs`, `scripts/prune-local-build-artifacts.mjs`, `.nvmrc` (`22.23.5`) و سخت‌گیرانه‌تر کردن `next.config.ts`, `proxy.ts`, `Dockerfile`, `docker-entrypoint.sh`, `scripts/deploy-remote.sh` و `.github/workflows/deploy.yml`.

---

## ۹. ممیزی ریسک Migrationها و احتمال تداخل با داده‌های Production

| محور بررسی | نتیجه ممیزی | سطح ریسک |
| :--- | :--- | :--- |
| **حذف اطلاعات (`DROP`/`TRUNCATE`/`DELETE`)** | صفر مورد در `0080`..`0084`. هیچ جدول یا ستونی در `public` لمس نمی‌شود. | **بسیار پایین (ایمن)** |
| **تغییر ستون یا تغییر نوع داده (`ALTER TYPE`)** | هیچ تغییری روی ستون‌های موجود `public` انجام نمی‌شود. در `classics` نیز فقط افزودن ستون با مقدار پیش‌فرض یا Nullable انجام شده است. | **بسیار پایین (ایمن)** |
| **تغییر شناسه‌ها (ID)** | تمام شناسه‌های `classics` از نوع `text` و کاملاً مستقل از شناسه‌های `public` هستند. | **بسیار پایین (ایمن)** |
| **Foreign Keyهای بین-Schema** | فقط ۲ FK قابل-Null به `public.ReferenceItem(id)` و `public.CatalogBook(id)` با `ON DELETE SET NULL`. در انتقال اولیه `NULL` هستند و قفل نوشتاری طولانی روی جداول پرترافیک `public` ایجاد نمی‌کنند. | **پایین** |
| **Unique Constraint و Seed `0081`** | فایل `0081` دو ردیف `'ferdowsi'` و `'shahnameh'` را `INSERT` می‌کند. هنگام اجرای `classics-content-migrate.mjs`، اگر داده لوکال برای `literary_worlds` یا `literary_works` (مثلاً `slug` یا `publication_status`) با ردیف seed متفاوت باشد، در حالت بدون `--baseline` ممکن است خطای `Destination conflicts` بدهد! | **متوسط — نیازمند توجه در Dry Run** |
| **اکستنشن `pg_trgm` در `0082`** | اگر کاربر دیتابیس سوپریوزر نباشد و `pg_trgm` نصب نشده باشد، `0082` با خطای `permission denied to create extension "pg_trgm"` متوقف می‌شود. | **بالا (مسدودکننده B3)** |
| **تریگرهای سلسله‌مراتبی و `CHECK` در `0083`** | قید `original_blocks_shape_check` و تریگر `work_sections_no_cycles` روی هر درج/به‌روزرسانی اجرا می‌شوند. `classics-content-migrate.mjs` با اجرای `SET CONSTRAINTS ALL IMMEDIATE` در انتهای تراکنش، صحت کل درخت را در همان مرحله `--dry-run` تضمین می‌کند. | **پایین (کنترل‌شده)** |

> **نکته کلیدی درباره `0081` و `classics-content-migrate.mjs`:** در `0081` ردیف `literary_works(id='shahnameh')` با `publication_status='draft'` ساخته می‌شود (چون ستون `publication_status` در `0082` با پیش‌فرض `'draft'` اضافه می‌شود)، در حالی که در دیتابیس محلی `publication_status='published'` است. بنابراین در اولین ایمپورت `shahnameh` به Production، استفاده از یک فایل `--baseline` استخراج‌شده از وضعیت بلافاصله پس از Migration `0084` در Production (با دستور `export shahnameh baseline-prod.json`) باعث می‌شود اسکریپت با امنیت کامل ردیف `shahnameh` را `update` کند و به `conflict` نخورد!

---

## ۱۰ و ۱۱. طراحی روش انتقال انتخابی و Idempotent (بدون جایگزینی دیتابیس Production)

**اصل قطعی:** دیتابیس Production (`ghafaseh_db`) هرگز نباید با `pg_restore` یا جایگزینی کل دیتابیس بازنویسی شود. تنها مسیر مجاز، انتقال انتخابی و تراکنشی بر پایه دو اسکریپت موجود در پروژه است:

### الف) انتقال محتوای دیتابیس (Idempotent و قابل تکرار)
استفاده از `scripts/classics-content-migrate.mjs` که ویژگی‌های زیر را به‌صورت توکار دارد:
1. **خروجی ایزوله بر اساس `work_id`:** دستور `export <work-id> <bundle.json>` در یک تراکنش `REPEATABLE READ READ ONLY` دقیقاً ۱۵ جدول محتوایی مرتبط با همان اثر را استخراج کرده و با چک‌سام `SHA-256` و اعتبارسنجی تمام کلیدهای خارجی داخلی (بدون لمس `public.*` و `page_views` و `contact_messages`) بسته‌بندی می‌کند.
2. **قفل ایمنی مقصد:** اجرای نوشتاری بدون تنظیم صریح `CLASSICS_EXPECT_TARGET=<host>:<port>/<db>` مسدود است.
3. **سه مرحله استاندارد برای هر اثر:**
   - **مرحله ۱ (`--read-only`):** مقایسه دقیق بسته با وضعیت فعلی دیتابیس مقصد و گزارش تعداد `insert`, `update`, `skip`, `conflict` بدون هیچ قفل نوشتاری.
   - **مرحله ۲ (`--dry-run`):** اجرای کامل درج/به‌روزرسانی در یک تراکنش با تمام قیدها و تریگرهای `0083` (`SET CONSTRAINTS ALL IMMEDIATE`) و سپس **`ROLLBACK`** کامل.
   - **مرحله ۳ (`--apply`):** اجرای واقعی و `COMMIT` اتمیک. در صورت تکرار مجدد همان بسته، تمام ردیف‌ها با مقایسه محتوا (`equalRow` بدون در نظر گرفتن timestampها) به‌صورت **`skip`** رد می‌شوند (کاملاً **Idempotent**).
4. **مدیریت به‌روزرسانی‌های آینده (Repeatable):** نگهداری فایل بسته هر انتشار به‌عنوان `--baseline` برای انتشار بعدی، تا تنها رکوردهایی که از آخرین انتشار تغییر کرده‌اند `update` شوند و اگر ادمین در Production تغییری داده باشد، اسکریپت آن را `conflict` تشخیص داده و بازنویسی نکند.
5. **محدوده آثار:** برای انتشار اولیه می‌توان ابتدا `shahnameh.json` و `golestan.json` را منتقل کرد و در صورت تأیید محصول، ۱۲ اثر دیگر را نیز با همین مکانیزم (به‌صورت تدریجی یا در همان پنجره) اضافه نمود.

### ب) انتقال رسانه‌ها (Idempotent و قابل تکرار)
استفاده از `scripts/classics-media-migrate.mjs`:
1. تولید `plan.json` با `scripts/classics-release-plan.mts` و تولید `media.json` (شامل لیست دقیق فایل‌ها، حجم و SHA-256) با دستور `manifest`.
2. انتقال فایل‌های `public/classics/*` به مسیر staging سرور `/opt/sites/qafaseman/releases/<GITHUB_SHA>/public/` با `--dry-run` ← `--apply` ← `--verify --require-complete` (کپی اتمیک با فایل موقت و `link`/`rename` و بررسی SHA-256 پس از نوشتن).
3. انتقال ۲۸ فایل legacy فردوسی به S3 با پرچم `--s3` و قفل ایمنی `CLASSICS_EXPECT_BUCKET=<s3-host>/<bucket>` (با `IfNoneMatch: "*"` برای درج جدید و `IfMatch: <ETag>` برای به‌روزرسانی امن).

---

## ۱۲. نیازمندی‌های جدید متغیرهای محیطی (ENV — فقط نام متغیرها)

### الف) متغیرهای جدید Runtime / Feature Flag (برای `/opt/sites/qafaseman/shared/.env.local`)
| نام متغیر | الزامی / اختیاری | توضیح و اثر در Production |
| :--- | :--- | :--- |
| `CLASSICS_ENABLED` | پیشنهادی | در نبود آن یا مقدار غیر از `"false"` مسیر `/classics` فعال است؛ برای نمایش لینک «جست‌وجو در شاهنامه‌سرا» در صفحه `/search` باید صراحتاً `"true"` باشد. |
| `CLASSICS_PUBLIC_INDEX` | پیشنهادی | باید `"true"` باشد تا آدرس‌های قفسه کهن در `sitemap.xml` و `/classics/sitemap.xml` ایندکس شوند. |
| `CLASSICS_GOLESTAN_EDITORIAL_PUBLIC` | کنترل انتشار | پیش‌فرض `"false"`. پس از تأیید نهایی محتوای گلستان برای نمایش عمومی خوانش مصور گلستان باید `"true"` شود. |
| `MIGRATION_DATABASE_URL` | اختیاری (مهم) | در صورتی که `DATABASE_URL` نقش غیرسوپریوزر داشته باشد، برای اجرای Migrationها (به‌ویژه `pg_trgm`) استفاده می‌شود و باید به همان هاست/پورت/دیتابیس `DATABASE_URL` اشاره کند. |
| `ANALYTICS_IP_SALT` | پیشنهادی | نمک هش کردن IP در آمار بازدید (`classics.page_views`) برای حفظ حریم خصوصی. |
| `CLASSICS_TEXT_PREVIEW` | اختیاری | پیش‌نمایش متون در وضعیت غیرمنتشر (در Production باید تنظیم نشود یا `"false"` باشد). |
| `NEXT_DIST_DIR` | اختیاری | پیش‌فرض `.next`؛ در Production نیازی به تغییر ندارد. |

### ب) متغیرهای قفل ایمنی اسکریپت‌های Migration و انتقال (فقط هنگام اجرای اسکریپت‌ها)
- `CLASSICS_EXPECT_TARGET` (الزامی برای `--dry-run` و `--apply` در `classics-content-migrate.mjs`)
- `CLASSICS_EXPECT_BUCKET` (الزامی برای `--s3` در `classics-media-migrate.mjs`)
- `EXPECTED_DATABASE_TARGET`, `EXPECTED_DATABASE_FINGERPRINT`, `EXPECTED_RELEASE_SHA`, `MIGRATION_WORKDIR` (برای `scripts/run-production-migrations.mjs`)

### ج) متغیرهای موجود که در `validate-runtime-env.mjs` اجباری و اعتبارسنجی می‌شوند
- `DATABASE_URL`, `JWT_SECRET` (حداقل ۳۲ کاراکتر و غیرپیش‌فرض), `APP_URL` یا `NEXT_PUBLIC_APP_URL` یا `NEXT_PUBLIC_BASE_URL` (الزاماً `https:` در Production), `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL`.

*(متغیرهای صرفاً QA/تست که در Production نیازی به آن‌ها نیست: `AUDIT_CLONE_DATABASE_URL`, `CLASSICS_TEST_DATABASE_URL`, `CLASSICS_QA_BASE_URL`, `CLASSICS_QA_OUTPUT`, `CLASSICS_PLAYWRIGHT_MODULE`, `CLASSICS_RELEASE_TEST_ADMIN_URL`, `CLASSICS_SMOKE_LEGACY_MEDIA`, `PG_BIN`.)*

---

## ۱۳. تحلیل Build و انتشار Standalone با توجه به محدودیت منابع سرور

**مشخصات سرور Production:** RAM: `3.8 GiB` | Swap: `6 GiB` | دیسک آزاد: `26 GB` | Next.js Standalone | PM2 (`qafaseman`, user `deployer`, port `3001`).

1. **عدم اجرای `next build` روی سرور Production (الزامی):**
   - با اضافه شدن `three`، `@react-three/fiber`، `@react-three/drei`، Next.js `16.4.5` و Tailwind v4، فرآیند `npm run build` به راحتی بیش از `2.5–3.5 GiB` رم مصرف می‌کند و در کنار PostgreSQL (`2.4 GB` دیتابیس) و پروسه فعال PM2، ساخت روی سرور باعث فشار شدید Swap یا OOM Kill شدن سرویس Production می‌شود.
   - **راهکار موجود و تاییدشده:** طبق `.github/workflows/deploy.yml`، کل فرآیند `npm ci`، `typecheck`، `lint`، `test`، `npm run build` و بسته‌بندی `standalone.tar.gz` روی Runner گیت‌هاب (`ubuntu-latest` با `Node 22.23.5`) انجام می‌شود و سپس تنها آرشیو آماده از طریق `rsync` به `/opt/sites/qafaseman/standalone.tar.gz` منتقل و با `scripts/deploy-remote.sh` به‌صورت اتمیک جایگزین می‌شود.
2. **حفاظت حافظه در Runtime:**
   - در `next.config.ts` مقدار `cacheMaxMemorySize` روی `16 MB` و `images.maximumDiskCacheSize` روی `256 MB` محدود شده است که برای سرور با `3.8 GiB` رم بسیار مناسب است.
   - پیشنهاد می‌شود در تنظیمات PM2 برای `qafaseman` مقدار `max_memory_restart` (مثلاً `900M`) و `NODE_OPTIONS="--max-old-space-size=1024"` بررسی و تنظیم باشد تا مصرف رم Node هیچ‌گاه به PostgreSQL آسیب نزند.
3. **حفظ حریم خصوصی و سبک‌سازی بسته:**
   - `next.config.ts` از طریق `outputFileTracingExcludes` و اسکریپت `scripts/prune-local-build-artifacts.mjs` پوشه‌های `public/uploads`، `qafaseh-classics-audit` و traceهای محلی را از بسته Standalone حذف می‌کند.

---

## ۱۴. محاسبه حجم بسته انتقال و فضای دیسک موردنیاز (Staging / Backup / Rollback)

با توجه به فضای آزاد فعلی **`26 GB`** روی سرور Production:

| بخش | حجم تقریبی | توضیح محاسبه |
| :--- | ---: | :--- |
| **بکاپ کامل دیتابیس Production قبل از انتشار** (`pg_dump -Fc`) | `~0.7 – 1.0 GB` | دیتابیس `2417 MB` در فرمت Custom فشرده معمولاً ۳۰٪ تا ۴۰٪ حجم اصلی است (در صورت plain SQL تا `2.5 GB`). |
| **فضای تست بازیابی بکاپ در دیتابیس موقت** *(اختیاری روی همان سرور)* | `~2.5 GB` | فقط در صورت تست Restore روی همان کانتینر `postgres-clean` (بلافاصله پس از تست حذف می‌شود). |
| **بکاپ نسخه فعلی Standalone** (`standalone.old.XXXXXX`) | `~0.25 – 0.4 GB` | نگهداری خودکار توسط `deploy-remote.sh` برای Rollback سریع. |
| **پوشه Stage رسانه در سرور** (`/opt/sites/qafaseman/releases/<SHA>/`) | `~0.38 GB` | شامل `public/classics/*` (`377.43 MB`) + `media.json` + بسته‌های JSON محتوا (`~60–110 MB` بسته به ۲ یا ۱۴ اثر). |
| **آرشیو `standalone.tar.gz`** (موقت حین Deploy) | `~0.42 – 0.46 GB` | `.next/standalone` محلی `570.87 MB` است که حدود `377 MB` آن فایل‌های فشرده WebP/GLB/PNG است؛ `deploy-remote.sh` پس از موفقیت آن را پاک می‌کند. |
| **نسخه جدید اکسترکت‌شده `.next/standalone`** | `~0.58 – 0.62 GB` | شامل سرور Next، `.next/static` (`6.82 MB`)، `public/classics` (`377.43 MB`) و `public/fonts` (`1.92 MB`). |
| **رشد دیتابیس Production پس از ایمپورت محتوای `classics`** | `~0.11 – 0.20 GB` | برای کل ۱۴ اثر + ایندکس‌های GIN معادل `184 MB` (برای فقط شاهنامه + گلستان حدود `~115 MB`). |
| **مجموع اوج مصرف دیسک (Peak) بدون Restore هم‌زمان** | **`~2.5 – 3.0 GB`** | کمتر از **۱۲٪** فضای آزاد `26 GB` (حاشیه امن بیش از `22 GB`). |
| **مجموع اوج مصرف دیسک (Peak) با Restore تستی هم‌زمان** | **`~5.0 – 5.5 GB`** | کمتر از **۲۲٪** فضای آزاد `26 GB` (حاشیه امن بیش از `20 GB`). |

---

## ۱۵. برنامه کامل انتشار، Dry Run، تست بازیابی بکاپ، راستی‌آزمایی و Rollback

### فاز ۰: آماده‌سازی کد و ساختار بسته انتقال (محلی)
1. پاک‌سازی فایل‌های موقت/checkpoint غیرضروری، Commit کردن تمام تغییرات معتبر (از جمله `0082`, `0083`, `0084`, `_journal.json`, `public/fonts/*`, `app/sitemap.xml/`, اسکریپت‌های `scripts/classics-*`) و ادغام در `master`.
2. تولید و نگهداری ساختار بسته انتقال (Release Bundle) با چیدمان استاندارد:
   ```text
   release-bundle-<GIT_SHA>/
   ├── manifest.sha256
   ├── content/
   │   ├── shahnameh.json          # خروجی classics-content-migrate.mjs export shahnameh
   │   ├── golestan.json           # خروجی classics-content-migrate.mjs export golestan
   │   └── [other-12-works.json]   # در صورت تایید محصول برای انتشار هر ۱۴ اثر
   ├── media/
   │   ├── plan.json               # خروجی classics-release-plan.mts
   │   ├── media.json              # خروجی classics-media-migrate.mjs manifest
   │   ├── ready                   # حاوی دقیقاً SHA-256 فایل media.json
   │   ├── public/                 # فقط فایل‌های تاییدشده در media.json
   │   └── legacy-media/uploads/   # ۲۸ فایل فردوسی جهت انتقال به S3
   └── migration-manifest.json     # منطبق با ۸۵ فایل drizzle (0000..0084)
   ```

### فاز ۱: پیش‌بررسی روی سرور Production (Read-Only)
1. بررسی نسخه Node کاربر `deployer` (`>= 22.23.5`)، فضای دیسک (`df -h`)، وضعیت رم (`free -h`) و وضعیت PM2 (`pm2 list`).
2. بررسی وجود اکستنشن `pg_trgm` در `ghafaseh_db` و شمارش پایه رکوردهای Production (`User=215`, `Account=101`, `Book=600`, `CatalogBook=21125`, `BookEdition=29254`, `ReferenceItem=18534`, `BlogPost=54`, `Activity=245`, `AnalyticsPageView=22215`, `drizzle.__drizzle_migrations=80`).
3. بررسی و افزودن متغیرهای جدید ENV در `/opt/sites/qafaseman/shared/.env.local` (بدون نمایش در لاگ).

### فاز ۲: بکاپ‌گیری و تست بازیابی بکاپ (Backup & Restore Drill)
1. تهیه بکاپ کامل از `postgres-clean` (`ghafaseh_db`) با `pg_dump -Fc --no-owner` و ذخیره SHA-256 آن.
2. **تست بازیابی بکاپ (Restore Verification):** بازیابی بکاپ در یک دیتابیس ایزوله موقت (ترجیحاً روی محیط Staging یا دیتابیس موقت `ghafaseh_restore_drill`) و تایید صحت شمارش رکوردهای کاربران و جداول کلیدی و `drizzle.__drizzle_migrations = 80`.
3. **اجرای Dry Run کامل روی دیتابیس کلون‌شده (Rehearsal):**
   - اجرای `0080` تا `0084` روی دیتابیس کلون‌شده و بررسی رسیدن ledger به `85`.
   - استخراج `baseline-shahnameh.json` از کلون (برای حل ردیف seed `0081`).
   - اجرای `classics-content-migrate.mjs import ... --read-only`، سپس `--dry-run`، سپس `--apply`، و اجرای مجدد `--read-only` برای تایید `insert=0, update=0, conflict=0` (اثبات Idempotency).
   - حذف دیتابیس موقت پس از تایید کامل.

### فاز ۳: Stage کردن رسانه‌ها و انتقال S3
1. انتقال ۲۸ فایل legacy فردوسی به S3 با `scripts/classics-media-migrate.mjs transfer ... --s3 --dry-run` و سپس `--apply` و `--verify`.
2. انتقال `public/` و `media.json` و `ready` به `/opt/sites/qafaseman/releases/<GITHUB_SHA>/` روی سرور با `--dry-run` ← `--apply` ← `--verify --require-complete`.

### فاز ۴: اجرای Migration و انتقال محتوا به Production
1. در صورت نیاز، نصب پیشاپیش `CREATE EXTENSION IF NOT EXISTS pg_trgm;` با نقش سوپریوزر.
2. اجرای `scripts/run-production-migrations.mjs preflight`، اعمال `npm run db:migrate` (فقط ۵ فایل `0080`..`0084`) و اجرای `scripts/run-production-migrations.mjs postflight` (تایید ledger=85 و ستون‌های `0084`).
3. استخراج `baseline-shahnameh.json` از Production (برای ردیف‌های seed‌شده توسط `0081`).
4. برای هر اثر مجاز (`shahnameh`, `golestan` و در صورت تایید سایر آثار):
   - اجرای `import <work-id> <bundle> --read-only` (با `--baseline` برای `shahnameh`).
   - اجرای `import <work-id> <bundle> --dry-run` (تایید صفر conflict و پاس شدن تمام قیدهای `0083`).
   - اجرای `import <work-id> <bundle> --apply`.

### فاز ۵: انتشار اپلیکیشن Standalone
1. اجرای Workflow گیت‌هاب `.github/workflows/deploy.yml` (`workflow_dispatch`) با ورودی `media_manifest_sha256`.
2. نظارت بر مراحل CI: تایید `ready` و checksum رسانه‌ها، `validate-runtime-env.mjs`، `typecheck`، `lint`، `test`، `build`، ساخت `standalone.tar.gz`، ارسال با `rsync` و اجرای اتمیک `scripts/deploy-remote.sh` با Health Check روی `http://127.0.0.1:3001/api/health`.

### فاز ۶: تست صحت اطلاعات و Smoke Check پس از انتشار
1. **تست حفظ کامل داده‌های کاربران Production:** مقایسه شمارش `User`, `Account`, `Book`, `CatalogBook`, `BookEdition`, `ReferenceItem`, `BlogPost`, `Activity`, `AnalyticsPageView` (باید `>=` مقادیر پیش از انتشار باشد).
2. **تست صحت محتوای قفسه کهن:** مقایسه تعداد رکوردهای هر جدول `classics.*` با manifest بسته انتقال.
3. **تست مسیرهای کلیدی وب (HTTP 200 و بدون خطای کنسول/تصویر شکسته):**
   - صفحات اصلی: `/`, `/books`, `/blog`, `/sitemap.xml`, `/robots.txt`, `/api/health`
   - قفسه کهن: `/classics`, `/classics/works/shahnameh`, `/classics/works/golestan`, `/classics/ferdowsi`, `/classics/ferdowsi/characters`, `/classics/ferdowsi/stories`, `/classics/sitemap.xml`
   - تست لود شدن حداقل یک تصویر از `public/classics/artwork/sections/`, یک تصویر از `golestan-stories/`, یک مدل `.glb` و یک تصویر `/classics/ferdowsi/uploads/*` از S3.

### فاز ۷: برنامه بازگشت به نسخه قبل (Rollback Plan)
به دلیل **ایزوله بودن کامل Schema `classics`**، Rollback بسیار سریع، تمیز و بدون خطر برای داده‌های کاربران است:

1. **Rollback فوری اپلیکیشن (کمتر از ۱ دقیقه — بدون دستکاری دیتابیس):**
   - `scripts/deploy-remote.sh` نسخه قبلی را در `/opt/sites/qafaseman/.next/standalone.old.<XXXXXX>` نگه می‌دارد.
   - توقف `qafaseman` در PM2، جابه‌جایی `.next/standalone` جدید به مسیر کناری، بازگرداندن `standalone.old.<XXXXXX>` به `.next/standalone` و ری‌استارت PM2 (`pm2 restart qafaseman --update-env`).
   - چون هیچ تغییری روی Schema `public` داده نشده، نسخه قبلی (`628de73`) بلافاصله و بدون هیچ ناسازگاری دیتابیسی با تمام داده‌های کاربران کار می‌کند.
2. **Rollback سطح نمایش بدون تغییر کد (Kill Switch):**
   - تنظیم `CLASSICS_ENABLED="false"` و `CLASSICS_GOLESTAN_EDITORIAL_PUBLIC="false"` در `shared/.env.local` و ری‌استارت PM2.
3. **Rollback دیتابیس (فقط در صورت تصمیم قطعی برای پاک‌سازی کامل `classics`):**
   - **هرگز** در صورت ایجاد داده جدید توسط کاربران پس از انتشار، کل دیتابیس را از بکاپ بازیابی نکنید (مگر در حالت Maintenance و قطعی کامل ترافیک).
   - برای حذف آثار Migrationهای `0080`..`0084` بدون لمس کاربران، می‌توان با بررسی دقیق و پس از Rollback کد، صرفاً `DROP SCHEMA classics CASCADE;` و حذف ۵ رکورد آخر (`0080`..`0084`) از `drizzle.__drizzle_migrations` را اجرا کرد.
