# پیگیری اجرای ادغام

## آخرین وضعیت: Phase 3.5

TECHNICALLY VERIFIED — PENDING MANUAL VISUAL QA. برند و Account/Theme/Support با قفسه یکپارچه شدند. Regression 460/0/0، HTTP 84/0، Typecheck/Build PASS و Lint چهار هشدار قدیمی. جزئیات و Commitها در گزارش 29 است. Phase 4 آغاز نشده.


## وضعیت تحویل طبق دستور نهایی مالک

Technical status: **TECHNICALLY VERIFIED**

Overall acceptance: **PENDING MANUAL VISUAL QA**

عملیات تکمیلی Phase 1–3 در همین Checkpoint متوقف شد. تأیید بصری نهایی با مالک است؛ شش رسانه Known Issue غیرمسدودکننده‌اند. عدم دسترسی ابزار مرورگر محدودیت محیطی ثبت‌شده است و بررسی اجرا‌نشده PASS نیست. راهنمای کامل صفحات، سرویس‌ها، تفاوت‌ها و checklist در 28-MANUAL-VISUAL-QA-HANDOFF.md قرار دارد. هیچ تست موفق، Migration یا عملیات بازیابی رسانه در این تحویل تکرار نشد. Phase 4 آغاز نشده؛ انتشار، Push، Merge و Deploy انجام نشد.

### سابقه ارزیابی‌ها (وضعیت‌های قدیمی با تحویل بالا جایگزین شده‌اند)


وضعیت: IN PROGRESS؛ پایان مأموریت اعلام نشده است. مسیر مصوب /classics/ferdowsi جایگزین پیشنهاد URL قبلی ممیزی شد.

| Task | Status | Dependencies | Acceptance | Files | Tests | Remaining |
|---|---|---|---|---|---|---|
| Baseline | PASS با محدودیت ثبت‌شده | گزارش‌های Phase 0 | Git و checks | baseline.json | Build و typecheck | baseline tests اولیه مستقل نبود |
| Phase 1 | پیاده‌سازی شده | Baseline | DB ایزوله و backup | scripts/classics-*، app/classics | restore و migration QA | بازبینی نهایی |
| Phase 2 | PARTIAL | Phase 1 | Feature/visual parity | app/classics/ferdowsi، components/classics | HTTP، مرورگر | ۶ رسانه، تکمیل QA |
| Phase 3 | پیاده‌سازی؛ QA نهایی در حال اجرا | Phase 2 | DB/auth/storage یکپارچه | db/classics.ts، drizzle/0080 و 0081 | reconciliation، regression | گزارش نتیجه نهایی |

هیچ Production، دامنه، Deploy، Push یا Bucket write اجرا نشده است. فایل‌های private و backup زیر .local-upload-metadata/classics-runtime و env مجزا قرار دارند.


به‌روزرسانی ۱۴۰۵/۰۹/۰۶: PostgreSQL مستقل پس از توقف محیط با recovery عادی بالا آمد؛ dry-run دوباره تمام ۱۴ جدول و ۱۹۷ رکورد را با hash برابر و صفر conflict تأیید کرد. آخرین regression ثبت‌شده ۴۲۴ PASS، صفر FAIL و ۸ SKIP است. Typecheck/Lint/Build نهایی پاس؛ Lint چهار هشدار قبلی دارد. ورود واقعی Q، ویرایشگر بخش‌های روایت و انتخاب شخصیت و تنظیمات مدیریت در مرورگر بررسی شد. Navigation داخلی مدیریت برای جلوگیری از تداخل با sidebar میزبان افقی شد. شش ارجاع رسانه همچنان مانع تأیید کامل‌اند؛ وضعیت کلی PARTIAL است.


نتیجه دور جدید 2026-11-27: Recovery کامل؛ 458 PASS / 0 FAIL / 0 SKIP و 75 HTTP PASS؛ Build/Typecheck/Lint موفق. شش رسانه همچنان BLOCKED. وضعیت کلی PARTIAL؛ visual evidence جامع و چرخه rollback کامل هنوز تأیید نشده‌اند. گزارش‌های 17 تا 27 مرجع وضعیت تازه هستند.


تصمیم جدید مالک محصول: شش رسانه ناموجود Known Issue غیرمسدودکننده‌اند. بازیابی بیشتر متوقف شد؛ DB referenceها حفظ‌اند. Fallback SVG لاجوردی/طلایی با عنوان صریح تصویر در دسترس نیست، در تصاویر و lightbox اعمال شد. تست helper و HTTP fallback پاس‌اند. Regression جدید 459 PASS / 0 FAIL / 0 SKIP؛ HTTP جدید 77 PASS / 0 FAIL.
