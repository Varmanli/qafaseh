# گزارش Phase 1

ساختار /classics و اولین جهان در ferdowsi ایجاد شد. CSS محتوایی زیر .classics-world محدود است؛ توکن‌های یکتای shah-* در ورودی Tailwind ثبت شدند تا utilityها واقعاً تولید شوند. فونت Vazirmatn و Theme مشترک میزبان به wrapper متصل‌اند.

PostgreSQL 17 مستقل روی 127.0.0.1:15439 با DB qafaseh_classics_integration ایجاد شد. guard اسکریپت‌ها همین host/port/database را الزام می‌کند. env اختصاصی ignored است. تمام داده‌ها واقعی و snapshot منبع READ ONLY هستند.

Backup custom و Restore در دیتابیس تازه انجام و شمارش دامنه تطبیق داده شد. Migration QA، public schema واقعی همین میزبان را در DB تازه کپی و 0080/0081 را با Drizzle migrator دو بار اجرا کرد: ۱۶ جدول و دقیقاً ۲ ledger entry. راه‌اندازی نهایی runbook را ببینید.
