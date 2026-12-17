# راهنمای انتشار قفسه کهن

این راهنما برای ساخت و تمرین بستهٔ انتشار و سپس اجرای مجاز روی مقصد است. تا تکمیل بررسی‌های رسانه و تحریریه، گردش کار انتشار را فراخوانی نکنید.

## محتوا و نام‌گذاری

شناسهٔ اثرها `shahnameh` و `golestan` است. خروجی انتقال به ترتیب مالکیت شامل جهان ادبی، اثر، نسخه، بخش‌ها، بلوک‌ها، یادداشت‌ها و در شاهنامه شامل داستان، نامور، تبار، پیوندها، زیرنویس و تصویرهای ثبت‌شده در محتوای داستان است. ابزار داده‌های تحریریهٔ ذخیره‌شده در JSONB را بدون تغییر وضعیت نگه می‌دارد. فایل‌های `lib/classics/golestan/` و دو manifest تصویر و زیرنویس `lib/classics/text/section-ban*.json` همراه نسخهٔ کد بررسی می‌شوند. گزارش ممیزی تصاویر، پوشه‌های کاری، dump و بسته‌های انتقال خارج از Git نگهداری می‌شوند.

گلستان فایل‌محور با نسخهٔ پین‌شده و تأییدشده فعال می‌شود. برای انتشار عمومیِ تحریریه باید تصمیم مستند صاحب انتشار دربارهٔ پیش‌نویس ثبت شود و سپس `CLASSICS_GOLESTAN_EDITORIAL_PUBLIC=true` در تنظیمات مقصد قرار بگیرد. متن اصلی از وضعیت انتشار نسخهٔ دیتابیس پیروی می‌کند. در شاهنامه، `meaning_draft` و `editorialDraft` به‌عنوان پیش‌نویس منتقل می‌شوند. انتشار آن‌ها مستلزم تأیید موردی و طرح انتشار تحریریه است. هماهنگی شمارهٔ بخش‌های گلستان به این صورت است که ۲۹۱ بخش دارای متن، همراه ریشه و هشت سرعنوان، ۳۰۰ رکورد ساختاری را تشکیل می‌دهند.

## ساخت بسته در مبدأ

دستورهای زیر از ریشهٔ مخزن با Node 22.23.5 اجرا می‌شوند. فایل محیطی فقط برای اتصال خواندنی به دیتابیس مبدأ است. پوشهٔ بسته را بیرون از مسیر قابل انتشار ایجاد کنید.

```bash
mkdir -p .local-upload-metadata/classics-release
R=.local-upload-metadata/classics-release
node --env-file=.env scripts/classics-content-migrate.mjs export shahnameh "$R/shahnameh.json"
node --env-file=.env scripts/classics-content-migrate.mjs export golestan "$R/golestan.json"
node --import tsx scripts/classics-release-plan.mts "$R" "$R/plan.json"
node scripts/classics-media-migrate.mjs manifest "$R/plan.json" public "$R/media.json"
```

تصاویر قدیمی S3 را در `$R/legacy-media/uploads/...` با کلیدهای manifest و هش مبدأ قرار دهید و manifest را با نام تازه بسازید. مسیر برنامه `/classics/ferdowsi/uploads/...` در bucket قفسه کلید `classics/ferdowsi/source/uploads/...` دارد. داده‌های بسته شامل `missing` برای ارجاعات بدون فایل، `fallbacks` برای جایگزین‌های صریح موجود در برنامه، `external` برای منابع برون‌سایتی و `unreferenced` برای فایل‌های خارج از بسته است. فایل‌افزایی برای هر مقصد با هش انجام می‌شود. در صورت قطع انتقال با `--apply --resume` همان دستور را تکرار کنید. برای جایگزینی فایل متفاوت، manifest قبلی را با `--baseline` معرفی کنید و ابتدا محل اجرای قبلی را برای rollback حفظ کنید.

مسیر رسانه‌های قدیمی در پاسخ HTTP با کش immutable سرو می‌شود. برای تغییر تصویر منتشرشده، کلید تازه برای بایت‌های تازه بسازید و ارجاع اثر را در همان نسخهٔ انتشار تغییر دهید.

## تمرین روی مقصد مستقل

```powershell
$env:CLASSICS_RELEASE_TEST_ADMIN_URL='postgresql://classics_test@127.0.0.1:15439/postgres'
node scripts/classics-release-db-check.mjs classics_release_mynext fresh
node scripts/classics-release-db-check.mjs classics_release_mynext_upgrade upgrade
$env:DATABASE_URL='postgresql://classics_test@127.0.0.1:15439/classics_release_mynext'
$env:CLASSICS_EXPECT_TARGET='127.0.0.1:15439/classics_release_mynext'
$r='.local-upload-metadata/classics-release'
node scripts/classics-content-migrate.mjs export shahnameh "$r/shahnameh-bootstrap.json"
node scripts/classics-content-migrate.mjs import shahnameh "$r/shahnameh.json" --dry-run --baseline "$r/shahnameh-bootstrap.json"
node scripts/classics-content-migrate.mjs import shahnameh "$r/shahnameh.json" --apply --baseline "$r/shahnameh-bootstrap.json"
node scripts/classics-content-migrate.mjs import golestan "$r/golestan.json" --dry-run
node scripts/classics-content-migrate.mjs import golestan "$r/golestan.json" --apply
node --import tsx scripts/classics-release-source-check.mts /path/to/pinned-shahnameh/source.json /path/to/pinned-golestan/source.json
node scripts/classics-media-migrate.mjs transfer "$r/media.json" public "$r/staged-public" --dry-run
node scripts/classics-media-migrate.mjs transfer "$r/media.json" public "$r/staged-public" --apply --resume
node scripts/classics-media-migrate.mjs transfer "$r/media.json" public "$r/staged-public" --verify
node scripts/classics-release-media-check.mjs
```

Dry run محتوایی همان قیود و triggerهای import را با تراکنش واقعی بررسی و در پایان rollback می‌کند. آن را روی clone اجرا کنید. برای به‌روزرسانی مقصدی که قبلاً داده دارد، `--baseline` باید export تأییدشدهٔ وضعیت پیشین باشد. ثبت خودکار نسخهٔ متعارض به‌عنوان baseline می‌تواند ویرایش مقصد را از بین ببرد. تکرار import به‌جز گزارش skip اثر پایدار دیگری ندارد. اختلاف با baseline عملیات را متوقف می‌کند.

برای مقایسهٔ نسخهٔ موجود روی Production، همان دستور `import` را با `--read-only` و نقش SELECT اجرا کنید. این حالت داخل تراکنش فقط‌خواندنی، طرح تغییرات را مقایسه می‌کند و قیود زمان درج را اجرا نمی‌کند.

آزمون `fresh`، schema خالی classics و دو جدول مرجع عمومی را می‌سازد و ۰۰۸۰ تا ۰۰۸۴ را اعمال می‌کند. آزمون `upgrade`، ابتدا ۰۰۸۰ و دو محتوای نمونه و یک تصویر می‌سازد، سپس ۰۰۸۱ تا ۰۰۸۴ را اعمال می‌کند. مسیر تاریخی ۰۰۰۰ تا ۰۰۸۴ روی دیتابیس کاملاً خالی در ۰۰۱۳ با نبودن `HomeFeaturedBook` متوقف شد. برای clone کامل، از backup سازگار یا baseline تأییدشدهٔ پروژه استفاده کنید. تاریخچهٔ موجود را دستی بازنویسی نکنید.

## ترتیب اجرا روی Production پس از مجوز کاربر

۱. نسخهٔ commit، manifest رسانه، دو bundle و checksum آن‌ها را ثبت کنید. Node، مسیر واقعی PM2 و نسخهٔ PostgreSQL و وضعیت ledger را روی مقصد بررسی کنید. بازسازی سالم برنامه و تمرین restore روی staging باید موفق باشند.

۲. مقصد، runtime credentials و migration credentials را با دسترسی مستقل مشخص کنید. روی میزبان PM2، فایل `/opt/sites/qafaseman/shared/.env.local` با تنظیمات نسخهٔ فعال و مجوز محدود آماده است. فایل محیطی runner فقط برای build است. `EXPECTED_DATABASE_TARGET` را طبق خروجی preflight یکسان با مقصد تأییدشده قرار دهید.

```bash
# روی میزبان و با دسترسی مدیر، هنگام آماده‌کردن نخستین انتشار با این workflow
install -d -m 0700 /opt/sites/qafaseman/shared
install -m 0600 /path/to/reviewed-runtime-env /opt/sites/qafaseman/shared/.env.local
```

```bash
# در checkout همان release، با DATABASE_URL مخصوص عملیات که از محیط امن خوانده شده
export RELEASE_COMMIT_SHA="$(git rev-parse HEAD)"
node scripts/generate-migration-manifest.mjs migration-manifest.json
node scripts/run-production-migrations.mjs preflight
umask 077
DATABASE_BACKUP_DIR=/opt/sites/qafaseman/backups node scripts/backup-production-db.mjs
# نام dump گزارش‌شده را ثبت کنید و روی یک DB مستقل restore کنید.
pg_restore --list /path/to/verified-before-release.dump
sha256sum /path/to/verified-before-release.dump
npm run db:migrate
node scripts/run-production-migrations.mjs postflight
```

۳. media release را در پوشهٔ همان SHA آماده کنید. سوییچ `--s3` به تنظیمات Arvan مقصد و `CLASSICS_EXPECT_BUCKET=hostname/bucket` نیاز دارد. قبل از انتقال، نسخهٔ اشیای مقصد یا کپی پشتیبان کلیدهای تغییر را حفظ کنید. بررسی فایل‌های public و objectهای S3 را با همان manifest انجام دهید.

```bash
R=/path/to/private-release-inputs
D="/opt/sites/qafaseman/releases/$RELEASE_COMMIT_SHA"
mkdir -p "$D/public"
cp "$R/media.json" "$D/media.json"
node scripts/classics-media-migrate.mjs transfer "$D/media.json" "$R/public-source" "$D/public" --dry-run --s3 --upload-source "$R/legacy-media" --require-complete
node scripts/classics-media-migrate.mjs transfer "$D/media.json" "$R/public-source" "$D/public" --apply --resume --s3 --upload-source "$R/legacy-media" --require-complete
node scripts/classics-media-migrate.mjs transfer "$D/media.json" "$R/public-source" "$D/public" --verify --s3 --require-complete
```

۴. clone به‌روز مقصد را با همان schema، رسانه و bundle تمرین کنید. پیش از import واقعی از هر اثر موجود در مقصد یک export بگیرید و اختلاف‌ها را بررسی کنید. برای شاهنامهٔ seed خالی، یک export بازبینی‌شده از همان seed می‌تواند baseline باشد. کاربر اجرایی Content Migration باید به جدول‌های موردنیاز `classics` محدود باشد. مقصد را با مقداری مثل `CLASSICS_EXPECT_TARGET=host:5432/dbname` تثبیت کنید.

```bash
node scripts/classics-content-migrate.mjs import shahnameh "$R/shahnameh.json" --apply --baseline /path/to/reviewed-shahnameh-baseline.json
node scripts/classics-content-migrate.mjs import golestan "$R/golestan.json" --apply
sha256sum "$D/media.json"
```

اگر گلستان در مقصد موجود است و تغییر آن تأیید شده، baseline بازبینی‌شدهٔ گلستان را برای دستور مربوط به آن بگذارید. گزارش counts و هش‌ها را کنار backup نگه دارید. بعد از بررسی محتوا و رسانه، هش SHA-256 خود فایل manifest را با `sha256sum "$D/media.json" | cut -d ' ' -f 1 > "$D/ready"` ثبت کنید. سپس workflow دستی **Deploy to Server** را روی شاخهٔ انتشار با همان هش فراخوانی کنید. workflow فایل‌های public را با SHA-256 بررسی می‌کند، خروجی standalone را می‌سازد و پیکربندی runtime را از میزبان می‌خواند. پس از health check، مسیرهای اصلی و مطالعهٔ هر دو اثر و sitemap را دوباره بررسی کنید.

```bash
media_manifest_sha="$(sha256sum "$R/media.json" | cut -d ' ' -f 1)"
gh workflow run deploy.yml --ref main -f "media_manifest_sha256=$media_manifest_sha"
```

## بازگشت برنامه و داده

- برنامه و public assets، واحد یکسان rollback هستند. مسیر نسخهٔ پیشین در لاگ deploy ثبت می‌شود. روی میزبان با همان کاربر `deployer` برنامه را متوقف کنید، مسیر جاری را با نام جدا نگه دارید، نسخهٔ قبلی را به مسیر `.next/standalone` برگردانید، سپس PM2 را با `PORT=3001` و همان runtime config راه‌اندازی کنید و `curl -fsS http://127.0.0.1:3001/api/health` را بزنید. خطای health check حین استقرار، بازگشت برنامه را از همان اسکریپت فعال می‌کند.
- DDLهای ۰۰۸۱ تا ۰۰۸۴ افزایشی‌اند. برای regression صرفاً برنامه، DDL را نگه دارید و سازگاری نسخهٔ قبل را در staging چک کنید.
- برای اشکال داده‌ای، انتشار اثر را با یک تغییر تأییدشده و محدود متوقف کنید. dump را به DB جداگانه restore کنید. از قبل و بعدِ همان کلیدهای اثر و هش‌های گزارش، patch معکوس بسازید و آن را در تراکنش با کنترل وابستگی و نسخه اجرا کنید. بازگرداندن کل dump روی DB فعال می‌تواند فعالیت کاربران پس از backup را از دست بدهد و مسیر rollback معمول نیست.
- تصویرهای تغییرکردهٔ S3 را از نسخه یا backup همان کلید برگردانید و هش مقصد را تأیید کنید. قبل از هر حذف موردی، بررسی کنید کلید به نسخه یا اثر دیگری ارجاع نشده باشد.

```bash
# روی میزبان و فقط برای rollback برنامه، پس از انتخاب مسیر از لاگ deployment
set -euo pipefail
release_root=/opt/sites/qafaseman/.next
previous_release="$release_root/standalone.old.<suffix-from-deploy-log>"
[[ "$previous_release" == "$release_root"/standalone.old.* && -f "$previous_release/server.js" ]]
failed_release="$(mktemp -d "$release_root/standalone.failed.XXXXXX")"
rmdir -- "$failed_release"
sudo -u deployer -H pm2 stop qafaseman
mv -- "$release_root/standalone" "$failed_release"
mv -- "$previous_release" "$release_root/standalone"
sudo -u deployer -H env PORT=3001 HOSTNAME=0.0.0.0 pm2 restart qafaseman --update-env
curl -fsS http://127.0.0.1:3001/api/health
```
