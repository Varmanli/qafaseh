# گزارش نهایی آمادگی انتشار به Production (Production Release-Ready Report)

> **وضعیت مرحله ۳:** پیاده‌سازی فیلتر انتشار آثار، ممیزی فایل‌های Commit و اسکن Secret، ساخت بسته انتقال مستقل (`497.45 MB`)، طراحی نصب ایزوله Node.js `22.23.5` و اجرای کنترل کیفیت نهایی با موفقیت کامل انجام شد.
> **محدودیت‌های رعایت‌شده:** هیچ تغییری روی Production، هیچ Push، Merge، Deploy یا Commit نهایی انجام نشده است. هیچ داده یا رسانه محلی حذف نشده و هیچ Workflow خودکاری فعال نشده است.
> **مخزن:** `c:\Users\amirhosein\Desktop\Project\multi-project-deploy\ghafaseh` (Branch: `codex/classics-integration` | Base Production: `master` / `628de73`)

---

## ۱. پیاده‌سازی فیلتر متمرکز انتشار آثار (`CLASSICS_VISIBLE_WORK_SLUGS`)

فیلتر سمت سرور و متمرکز **`CLASSICS_VISIBLE_WORK_SLUGS="shahnameh,golestan"`** در لایه‌های کاتالوگ، متن، جست‌وجو، Sitemap، API و صفحات پیاده‌سازی شد. **هیچ محتوایی از ۱۲ اثر دیگر حذف نشده** و در آینده تنها با افزودن slug هر اثر به این متغیر محیطی (یا تنظیم `*` / خالی گذاشتن آن) امکان فعال‌سازی تدریجی آن‌ها وجود دارد.

### فایل‌های پیاده‌سازی‌شده و پوشش کامل ۱۰ بخش
| فایل | نقش در کنترل دسترسی سمت سرور |
| :--- | :--- |
| `lib/classics/catalog/visibility.ts` *(جدید)* | پارس `CLASSICS_VISIBLE_WORK_SLUGS`، توابع `isWorkSlugVisible`، `filterVisibleWorks` و `isWorkHrefVisible`. |
| `lib/classics/catalog/index.ts` | اعمال فیلتر در `getWorkBySlug`، `getVisibleClassicalWorks`، `getWorksByCategory`، `getCategoryWorkCount`، `getWorksByAuthor`، `getFeaturedWorks`، `getHeritageWorks` و `searchClassicalCatalog` (حفظ `getCatalogWorkBySlug` صرفاً برای تعریف اسکیمای ادمین). |
| `lib/classics/catalog/directory.ts` | محدودسازی فهرست آثار (`/classics/works`) به آثار مجاز. |
| `lib/classics/text/store.ts` | گیت سمت سرور در خط اول `publicEdition(slug)`: برای هر اثر غیرمجاز `null` برمی‌گرداند ← تمام مسیرهای `/read`، `/text-search` و API `/api/classics/reading/[slug]` مستقیماً **HTTP 404** برمی‌گردانند. |
| `app/classics/sitemap.ts` | محدودسازی `/classics/sitemap.xml` به `getVisibleClassicalWorks()` (فقط شاهنامه و گلستان). |
| `app/classics/works/[slug]/page.tsx` | `generateStaticParams`، `generateMetadata` (جلوگیری از انتشار عنوان/OG/Canonical/Structured Data آثار مخفی) و `notFound()` برای مسیرهای مستقیم آثار مخفی. |
| `app/classics/page.tsx` و `lib/classics/home-customization.ts` | مخفی‌سازی آثار غیرمجاز در بخش «آثار منتخب» و فیلتر خودکار لینک‌های بخش «گنجینه‌های کمتر شناخته‌شده» با `isWorkHrefVisible`. |
| `.env.example` | مستندسازی `CLASSICS_VISIBLE_WORK_SLUGS="shahnameh,golestan"`. |
| `lib/classics/catalog/visibility.test.ts` *(جدید)* | تست‌های خودکار پوشش‌دهنده تمام ۱۲ اثر مخفی، شاهنامه، گلستان، فهرست، جست‌وجو، نویسنده، دسته‌بندی و حالت `*`. |

---

## ۲. ممیزی فایل‌های آماده Commit، اسکن Secret و تفاوت نهایی با Production

- **کل اقلام `git status --porcelain`:** `327` مورد
  - **آماده Commit (دسته‌های ۱ تا ۶ + مستندات انتشار):** **`229` مسیر** (`338` فایل پس از باز کردن پوشه‌ها) شامل کد قفسه کهن، `CLASSICS_VISIBLE_WORK_SLUGS`، Migrationهای `0082`..`0084` و `_journal.json`، فونت‌های `public/fonts/*`، ساختار جدید Sitemap (`app/sitemap.xml/` و `app/sitemaps/` جایگزین `app/sitemap.ts` حذف‌شده)، تنظیمات Deploy/Build و اسکریپت‌های انتقال.
  - **مستثنی از Commit (`98` مورد):** اسکریپت‌های محلی Blender/تولید محتوا (`scripts/shahnameh-*.py`، `scripts/golestan-*.ts` و…)، checkpointهای QC محلی (`docs/shahnameh-*-qc-checkpoint-*`، `docs/golestan-first-*`، `docs/shahname-v3-batches/`) و `qafaseh-classics-implementation/build-trace-privacy.json`.
  - **فایل‌های Gitignored (خارج از Git):** `public/classics/artwork/`، `public/classics/shahnameh-hero/`، `public/uploads/`، `.env`، `.env.local`، `.next/` و `.local-upload-metadata/`.
- **نتیجه اسکن Secret روی کل `338` فایل آماده Commit:** **صفر Secret واقعی** (فقط ۲ مورد کاذب: مقدار نمونه در `.env.example` و رشته تست ساختگی در `lib/classics/text/security.test.ts`).
- **تفاوت نهایی با Production (`628de73`):** ۸ کامیت پیشین روی `codex/classics-integration` + ۲۲۹ مسیر آماده Commit نهایی RC (۵ Migration جدید `0080`..`0084`، زیرساخت کامل قفسه کهن، کنترل انتشار آثار، سئو/Sitemap، فونت‌ها و ارتقای امنیتی Next `16.4.5` و Node `22.23.5`).
- **پس از تأیید شما برای Commit نهایی:** `node scripts/generate-migration-manifest.mjs migration-manifest.json` با `GIT_COMMIT_SHA` کامیت نهایی اجرا و مقدار `rcCommitSha` در `BUNDLE-METADATA.json` بسته انتقال نیز به همان SHA متصل می‌شود.

---

## ۳. بسته انتشار مستقل و اعتبارسنجی‌شده (`497.45 MB`)

بسته کامل خارج از مخزن Git در مسیر زیر ساخته و تمام فایل‌های آن با `SHA-256` اعتبارسنجی شدند:
- **مسیر محلی بسته:** `c:\Users\amirhosein\Desktop\Project\multi-project-deploy\qafaseh-release-bundle-rc`
- **مقدار دقیق ورودی `media_manifest_sha256` برای `.github/workflows/deploy.yml`:**
  `ccfb5d844dd03b9e4b1c38e17f72bca5c6905ef3600ce595976d6c608db80f46`

| فایل در بسته انتقال | تعداد اقلام داخلی | حجم (MB) | پیشوند SHA-256 |
| :--- | :--- | ---: | :--- |
| `content/shahnameh.json` | 15 جدول شاهنامه (`49,611` بیت، `49,626` حاشیه، `919` بخش) | 75.12 | `6e8b69b4071a956e...` |
| `content/golestan.json` | 15 جدول گلستان (`1,992` بلوک، `300` بخش) | 2.57 | `f72600cdeef01e7e...` |
| `archives/classics-public-media.tar.gz` | 1,240 فایل `public/classics/*` (`missing: 0`) | 356.37 | `023c4e49ed4a17a2...` |
| `archives/classics-legacy-s3-media.tar.gz` | 26 فایل Legacy فردوسی جهت آپلود به S3 | 61.33 | `15dddab7e6d18dbc...` |
| `archives/classics-fonts.tar.gz` | 33 فایل فونت فارسی (`public/fonts/*`) | 1.59 | `bf9a5a7ebcb672e4...` |
| `manifests/media.json` + `manifests/ready` | 1,266 فایل تاییدشده (`missing: 0`, `fallbacks: 6`) | 0.43 | `ccfb5d844dd03b9e...` |
| `manifests/fonts-manifest.json` | 33 فایل فونت | 0.01 | `6fd340e1bf79dce5...` |
| `manifests/legacy-s3-manifest.json` | 28 فایل منبع Legacy | 0.01 | `482eb8862294ca05...` |
| `manifests/migration-manifest.json` | 85 Migration (`0000`..`0084`) | 0.02 | `126e4d0e54483afb...` |
| `CHECKSUMS.sha256` + `BUNDLE-METADATA.json` + `BUNDLE-README.md` | چک‌سام کل بسته و دستورالعمل انتقال | — | — |
| **مجموع حجم بسته انتقال** | — | **497.45** | — |

*(دستورالعمل کامل گام‌به‌گام انتقال و بررسی `sha256sum -c CHECKSUMS.sha256` در فایل `BUNDLE-README.md` داخل همین پوشه ثبت شده است.)*

---

## ۴. زیرساخت Production و نصب ایزوله Node.js `22.23.5` (بدون اثر بر سایر سایت‌ها)

### وضعیت فعلی سرور Production (تأییدشده)
- `pg_trgm 1.6`: **نصب و فعال** (مسدودکننده دیتابیس کاملاً برطرف شده است).
- فضای دیسک آزاد: **`26 GB`** (اوج نیاز کل انتشار زیر `3 GB` است).
- Node.js سراسری سرور: **`v22.23.4`** (`npm 10.9.9`) — الزام امنیتی `22.23.5` در کد دست‌نخورده و فعال باقی می‌ماند.

### روش نصب ایزوله Node.js `22.23.5` فقط برای سرویس قفسه (`deployer` / `qafaseman`)
برای این‌که Node.js سراسری سرور (`v22.23.4`) و سایر سایت‌ها کوچک‌ترین تغییری نکنند، باینری رسمی Linux x64 نسخه `22.23.5` را با اعتبارسنجی `SHASUMS256.txt` صرفاً در مسیر اختصاصی قفسه نصب می‌کنیم:

```bash
# ۱) دانلود و اعتبارسنجی SHA-256 نسخه رسمی Node.js 22.23.5 (در مسیر ایزوله قفسه)
mkdir -p /opt/sites/qafaseman/runtime
cd /tmp
curl -fsSLO https://nodejs.org/dist/v22.23.5/node-v22.23.5-linux-x64.tar.xz
curl -fsSLO https://nodejs.org/dist/v22.23.5/SHASUMS256.txt
grep " node-v22.23.5-linux-x64.tar.xz$" SHASUMS256.txt | sha256sum -c -

# ۲) استخراج در مسیر اختصاصی قفسه و تنظیم مالکیت deployer
tar -xJf node-v22.23.5-linux-x64.tar.xz -C /opt/sites/qafaseman/runtime
ln -sfn /opt/sites/qafaseman/runtime/node-v22.23.5-linux-x64 /opt/sites/qafaseman/runtime/current
chown -R deployer:deployer /opt/sites/qafaseman/runtime
rm -f /tmp/node-v22.23.5-linux-x64.tar.xz /tmp/SHASUMS256.txt

# ۳) راستی‌آزمایی بدون تغییر Node سراسری
/opt/sites/qafaseman/runtime/current/bin/node -v   # خروجی: v22.23.5
node -v                                            # خروجی: v22.23.4 (سایر سایت‌ها دست‌نخورده)
```

### اتصال به PM2 و `deploy-remote.sh` بدون تغییر سیستم
- هنگام اجرای `deploy-remote.sh` و سرویس PM2 `qafaseman`، صرفاً `PATH="/opt/sites/qafaseman/runtime/current/bin:$PATH"` را به محیط `deployer` (در دستور PM2 یا `~/.profile` کاربر `deployer` در صورت اختصاصی بودن کاربر) تزریق می‌کنیم، یا PM2 را با `--interpreter /opt/sites/qafaseman/runtime/current/bin/node` اجرا می‌کنیم:
  ```bash
  sudo -u deployer -H env PATH="/opt/sites/qafaseman/runtime/current/bin:$PATH" PORT=3001 HOSTNAME=0.0.0.0 \
    pm2 start /opt/sites/qafaseman/.next/standalone/server.js --name qafaseman --cwd /opt/sites/qafaseman/.next/standalone \
    --interpreter /opt/sites/qafaseman/runtime/current/bin/node --max-memory-restart 900M
  sudo -u deployer -H pm2 save
  ```
- به این ترتیب `validate-runtime-env.mjs` با `v22.23.5` اجرا شده و پاس می‌شود و هیچ سرویس دیگری روی سرور تحت تأثیر قرار نمی‌گیرد.

---

## ۵. نتایج کنترل کیفیت نهایی و برنامه اجرای ۲۴ تست Skip شده در Staging

### الف) نتایج کنترل کیفیت نهایی (پس از پیاده‌سازی `CLASSICS_VISIBLE_WORK_SLUGS`)
| آزمون | نتیجه | جزئیات |
| :--- | :---: | :--- |
| **تست مخفی‌سازی آثار + کاتالوگ/جست‌وجو/فهرست** | **PASS** | `21/21` تست (`visibility.test.ts`, `catalog.test.ts`, `directory.test.ts`, `search.test.ts`, `home-customization.test.ts`) |
| **تست زنده سمت سرور (`publicEdition`, `readingEdition`, `sitemap`)** | **PASS** | تحت `CLASSICS_VISIBLE_WORK_SLUGS="shahnameh,golestan"`: شاهنامه و گلستان در دسترس؛ هر ۱۲ اثر دیگر `null` (404)؛ Sitemap دقیقاً ۲ URL اثر (`shahnameh` و `golestan`) |
| **TypeScript (`npm run typecheck`)** | **PASS** | `0` خطا |
| **ESLint (`npm run lint`)** | **PASS** | `0` خطا (`4` هشدار غیرمسدودکننده قبلی) |
| **تست‌های امنیتی (`npm run test:security`)** | **PASS** | `22` تست (`19` قبول، `0` خطا، `3` ردشده DB-gated) |
| **مجموعه کامل تست‌ها (`npm test`)** | **PASS** | `474`+`2` تست (`455` قبول، `0` خطا، `21` ردشده DB-gated) |
| **Production Standalone Build (`npm run build`)** | **PASS** | موفق در `1m59s` (`178` صفحه استاتیک، `postbuild` پاک‌سازی traceهای خصوصی با `0` نشت) |
| **بررسی Manifest و ایمنی انتقال رسانه** | **PASS** | `1,266` فایل (`missing: 0`) + `8/8` آزمون `classics-release-media-check.mjs` |

### ب) برنامه اجرای واقعی ۲۱ تست یکتا (۲۴ اجرای Skip شده) در محیط Staging
۲۱ تست Skip شده در `npm test` (که ۳ مورد آن در `test:security` نیز تکرار شده و مجموعاً ۲۴ اجرای Skip شده را می‌سازد) همگی **DB-Gated** هستند و صرفاً به دلیل نبود اتصال `DATABASE_URL` در اجرای ایزوله بدون دیتابیس رد شده‌اند. در محیط **Staging** (روی دیتابیس کلون‌شده و مستقل `ghafaseh_staging`، هرگز روی `ghafaseh_db` Production) باید این تست‌ها به‌صورت واقعی اجرا شوند:

1. **گروه امنیت و احراز هویت (۳ تست — مشترک با `test:security`):**
   - `lib/auth/phone-signup-db.test.ts` (تست #55: ثبت‌نام رمزعبور و OTP)
   - `lib/auth/security-db.test.ts` (تست #66: تراکنش‌های امنیتی هم‌زمان)
   - `lib/auth/sms-otp-db.test.ts` (تست #74: ایجاد/اتصال اکانت هم‌زمان OTP)
2. **گروه قفسه کهن و یکپارچگی متن (۳ تست):**
   - `lib/classics/text/audit-clone-publisher.test.ts` (تست‌های #185، #186: انتشار idempotent و سریال‌سازی هم‌زمان)
   - `lib/classics/text/security-db.test.ts` (تست #192: مالکیت، جلوگیری از حلقه درخت، کنترل دید و جست‌وجو)
3. **گروه کاتالوگ، کتابخانه، مجله، لیست‌ها و شبکه اجتماعی (۱۵ تست):**
   - بلاگ/مجله (#83)، کتابخانه و ویرایش‌ها (#89)، کشف ۲۰هزار کتاب و نویسندگان (#105، #106، #107، #132)، لیست‌های مطالعه (#114)، جست‌وجوی عمومی و پروفایل (#149)، کتاب‌شناسی و کتاب‌های Canonical (#415)، لایک‌ها، کامنت‌ها و فالو/فید (#445، #446، #447، #448، #450، #452).
4. **دستور اجرا در Staging (روی `ghafaseh_staging` ایزوله):**
   ```bash
   NODE_ENV=test DATABASE_URL="postgresql://<staging_user>:<pass>@127.0.0.1:5433/ghafaseh_staging" \
     /opt/sites/qafaseman/runtime/current/bin/node --test --import tsx --test-concurrency=1 \
     lib/auth/*-db.test.ts lib/classics/text/*-db.test.ts lib/classics/text/audit-clone-publisher.test.ts
   ```
   و سپس اجرای کامل `npm test` با `DATABASE_URL` متصل به `ghafaseh_staging` تا تعداد `skipped` به **`0`** برسد.

---

## ۶. مراحل اجرایی Staging، موارد باقی‌مانده قبل از Go-Live و دستورالعمل Rollback

### موارد باقی‌مانده تا Go-Live
1. **تأیید مالک پروژه برای اجرای Commit نهایی RC** روی شاخه فعلی (فقط `229` مسیر تاییدشده)، به‌روزرسانی `migration-manifest.json` و ثبت `rcCommitSha` در `BUNDLE-METADATA.json`.
2. **نصب ایزوله Node.js `22.23.5`** در `/opt/sites/qafaseman/runtime/current` روی سرور.
3. **اجرای کامل چرخه Staging** روی `/opt/sites/qafaseman-staging` (پورت `3002`، دیتابیس کلون‌شده `ghafaseh_staging`، بدون Job پس‌زمینه و بدون سرویس خارجی Production) + اجرای ۲۴ تست DB-gated + `scripts/classics-release-smoke.mjs` با `CLASSICS_VISIBLE_WORK_SLUGS="shahnameh,golestan"`.
4. **اجرای پنجره انتشار Production:** بکاپ `pg_dump -Fc` ← آپلود ۲۶ فایل S3 و Stage کردن `1,240` فایل `public` ← اجرای `0080`..`0084` ← ایمپورت `shahnameh.json` (با baseline) و `golestan.json` ← افزودن `CLASSICS_VISIBLE_WORK_SLUGS="shahnameh,golestan"` (و `CLASSICS_ENABLED="true"`, `CLASSICS_PUBLIC_INDEX="true"`, `CLASSICS_GOLESTAN_EDITORIAL_PUBLIC="true"`) به `shared/.env.local` ← اجرای دستی `workflow_dispatch` در `.github/workflows/deploy.yml` با ورودی `media_manifest_sha256`.

### دستورالعمل Rollback
1. **بازگشت فوری اپلیکیشن (< ۱ دقیقه — صفر اثر روی داده‌های کاربران):**
   ```bash
   sudo -u deployer -H pm2 stop qafaseman
   mv /opt/sites/qafaseman/.next/standalone /opt/sites/qafaseman/.next/standalone.failed.$(date +%s)
   mv /opt/sites/qafaseman/.next/standalone.old.<XXXXXX> /opt/sites/qafaseman/.next/standalone
   sudo -u deployer -H env PORT=3001 HOSTNAME=0.0.0.0 pm2 restart qafaseman --update-env
   curl -fsS http://127.0.0.1:3001/api/health
   ```
2. **خاموش‌سازی فوری بدون تغییر کد (Kill Switch):** تنظیم `CLASSICS_ENABLED="false"` و `CLASSICS_GOLESTAN_EDITORIAL_PUBLIC="false"` در `shared/.env.local` و ری‌استارت PM2.
3. **پاک‌سازی دیتابیس (فقط در صورت تصمیم قطعی پس از Rollback کد):** بدون لمس `public.*`، اجرای `DROP SCHEMA classics CASCADE;` و حذف ۵ رکورد `0080`..`0084` از `drizzle.__drizzle_migrations`.
