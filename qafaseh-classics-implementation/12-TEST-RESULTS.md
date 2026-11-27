# نتایج آزمون‌ها

آخرین نتیجه قطعی موجود پیش از دور نهایی: Full regression شامل ۴۳۱ تست، ۴۲۳ PASS، صفر FAIL و ۸ SKIP؛ log در final-regression-tests.log. Targeted regression دیتابیس و migration شامل ۴۵ PASS بود.

HTTP QA شامل rendering، auth، origin، rollback تراکنش، draft privacy، JSON validation، CRUD واقعی چهار Entity و checksum دریافت رسانه است؛ تعداد نهایی از http-qa.json خوانده شود.

Production build یک بار با همه Routeهای افزوده PASS شد؛ بعد از اصلاحات نهایی، build/typecheck/lint/regression دوباره در حال اجرا هستند و گزارش نهایی باید به logهای final-* تکیه کند. Migration QA با Drizzle migrator دو بار، ۱۶ جدول و ۲ ledger: PASS. Backup/Restore: PASS.

مشکلات شناسایی و رفع‌شده: binding helper schema، enum qualification، date timezone، missing historical search/thread triggers در DB تازه، expected journal list، parent/children transaction، stale cache بعد از create و token generation Tailwind. قوانین امنیتی یا تست برای پاس شدن خاموش نشدند. Runtime clone/generated files از lint مستثنا شده‌اند؛ سورس محصول مستثنا نشده است.

۸ Skip باید از log با دلیل خود بررسی شوند؛ اجرای نشده‌ها PASS محسوب نمی‌شوند.


به‌روزرسانی ۱۴۰۵/۰۹/۰۶: PostgreSQL مستقل پس از توقف محیط با recovery عادی بالا آمد؛ dry-run دوباره تمام ۱۴ جدول و ۱۹۷ رکورد را با hash برابر و صفر conflict تأیید کرد. آخرین regression ثبت‌شده ۴۲۴ PASS، صفر FAIL و ۸ SKIP است. Typecheck/Lint/Build نهایی پاس؛ Lint چهار هشدار قبلی دارد. ورود واقعی Q، ویرایشگر بخش‌های روایت و انتخاب شخصیت و تنظیمات مدیریت در مرورگر بررسی شد. Navigation داخلی مدیریت برای جلوگیری از تداخل با sidebar میزبان افقی شد. شش ارجاع رسانه همچنان مانع تأیید کامل‌اند؛ وضعیت کلی PARTIAL است.


نتیجه دور جدید 2026-11-27: Recovery کامل؛ 458 PASS / 0 FAIL / 0 SKIP و 75 HTTP PASS؛ Build/Typecheck/Lint موفق. شش رسانه همچنان BLOCKED. وضعیت کلی PARTIAL؛ visual evidence جامع و چرخه rollback کامل هنوز تأیید نشده‌اند. گزارش‌های 17 تا 27 مرجع وضعیت تازه هستند.
