# Pipeline واقعی مهاجرت

دستورها در runbook آمده‌اند. Extract فقط REPEATABLE READ READ ONLY و allowlist ۱۴ جدول را اجرا می‌کند؛ snapshot شامل اطلاعات تماس است و private/ignored باقی می‌ماند. Validate حضور جدول و ID تکراری را بررسی می‌کند. Transform داده را بدون کوتاه‌کردن HTML، تغییر Slug یا merge حدسی نگه می‌دارد. Import با upsert حفظ ID و transaction اجرا می‌شود. Reconcile SHA-256 canonical روی همه ستون‌های مبدأ و همه IDهای مبدأ است.

۱۹۷ رکورد در ۱۴ جدول منتقل شد. تاریخ date-only بازدیدها با view_date::text استخراج می‌شود تا timezone روز را تغییر ندهد. metadata JSONB با serialize درست ارسال می‌شود. Import چند بار اجرا و تمام hashها برابر ماندند؛ dry-run هیچ write در DB ندارد.

ID mapping در id-map.json ثبت شده و ۱:۱ است. دو مدل رابطه مبدأ جدا حفظ شده‌اند؛ ادغام حدسی وجود ندارد. Snapshot منبع خصوصی است، ولی خروجی گزارش محتوای پیام تماس یا credential ندارد.
