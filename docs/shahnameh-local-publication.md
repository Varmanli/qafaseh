# انتشار محلی محتوای تأییدشده شاهنامه

این ابزار پس از ممیزی واقعی و تهیه و آزمون بازگردانی نسخهٔ پشتیبان نهایی به کار می‌رود؛ وجود آن به معنی تأیید محتوای فعلی نیست. ابزار فقط پایگاه `qafaseh` روی پورت `5432` و آدرس loopback را می‌پذیرد و به production متصل نمی‌شود. پیش‌نویس‌ها و منابع اصلی باقی می‌مانند. معنی رسمی موجود و روایت یا خلاصهٔ متفاوت بازنویسی نمی‌شود و تعارض کل تراکنش را بازمی‌گرداند. برای تصمیم‌گیری دربارهٔ معنی‌های منتشرشدهٔ قبلی، روند جداگانهٔ ثبت دلیل و نسخهٔ قبلی لازم است.

دو فایل پشتیبان مجزای PostgreSQL custom-format، شامل نسخهٔ پیش از ممیزی و نسخهٔ نهایی تازه، باید از قبل تهیه و بازگردانی آنها جداگانه آزموده شده باشد. ابزار هر دو هش را حساب می‌کند و با `pg_restore` تمام آرشیو را می‌خواند؛ این بررسی جای بازگردانی آزمایشی، اثبات زمان تهیه یا احراز تعلق نسخهٔ پشتیبان به پایگاه مقصد را نمی‌گیرد. فایل‌های پشتیبان را در مسیر مطلق ثبت کنید.

ورودی یک فایل JSON با ساختار زیر است. این نمونه صرفاً برای نشان دادن قالب است و شناسه‌ها و هش‌ها مقادیر واقعی نیستند:

```json
{
  "backups": {
    "pgRestorePath": "C:/Program Files/PostgreSQL/17/bin/pg_restore.exe",
    "initial": { "path": "C:/absolute/initial.dump", "sha256": "<sha256>" },
    "final": { "path": "C:/absolute/final.dump", "sha256": "<sha256>" }
  },
  "manifest": {
    "status": "approved",
    "editionId": "shahnameh-ganjoor-d275703c5b53",
    "reviewer": "نام بازبین",
    "reviewedAt": "2026-12-06T00:00:00Z",
    "sections": [{
      "status": "approved",
      "sectionId": "شناسه بخش",
      "fingerprint": "<sha256 محتوای editorialDraft بخش>",
      "publishNarrative": true,
      "meanings": [{
        "status": "approved",
        "blockId": "شناسه بیت",
        "draftId": "شناسه annotation پیش‌نویس",
        "fingerprint": "<sha256 متن بیت و معنی پیش‌نویس>"
      }]
    }]
  }
}
```

برای محاسبهٔ fingerprint از تابع صادرشدهٔ `fingerprint` در `lib/classics/text/audit-clone-publisher.ts` استفاده کنید: ورودی بخش همان شیء `metadata.editorialDraft` است. ورودی بیت شیء `{ block, draft }` است؛ `block` شامل `id, block_kind, hemistich_first, hemistich_second, body` و `draft` شامل `id, body, metadata` است. هش باید پس از مطالعهٔ همین نسخه و ثبت نتیجهٔ بازبینی محاسبه شود؛ هش به‌تنهایی گواه صحت ادبی نیست. بیت‌های دارای `needsHumanReview` یا پیش‌نویس تکراری منتشر نمی‌شوند. `publishNarrative: false` تنها معنی‌های تأییدشده را منتقل می‌کند.

پس از تکمیل پیش‌شرط‌ها، از ریشهٔ پروژه اجرا شود:

```powershell
node --import tsx scripts/classics-publish-approved-local.ts C:/absolute/approved-manifest.json --apply
```

اجرای مجدد همان مانیفست بدون تکرار رکورد پشتیبانی می‌شود. اطلاعات تأیید در metadata ذخیره می‌شود. فایل مانیفست و پشتیبان‌ها را برای بازگشت و ممیزی نگه دارید. آزمون یکپارچهٔ ابزار فقط با متغیر `AUDIT_CLONE_DATABASE_URL` و دیتابیس مجزای `qafaseh_restore_audit_*` اجرا می‌شود؛ آزمون‌های fixture هیچ دستوری روی دیتابیس اصلی اجرا نمی‌کنند.
