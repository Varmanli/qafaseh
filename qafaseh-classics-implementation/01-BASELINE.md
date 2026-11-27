# Baseline و محدودیت آن

مرجع ماشین‌خوان: baseline.json؛ SHA فایل‌های tracked و فهرست Routeهای هر دو پروژه در آن ثبت شده است.

- Q HEAD: 628de73bd17b25fa8318484035c9ec92586203e3؛ شاخه اولیه master و شاخه کاری codex/classics-integration.
- S HEAD: 69a95111aed6490f28a639c2930431c7d01ce8de؛ منبع مستقل حفظ شد.
- Q پیش از اجرا فقط artifacts/ و qafaseh-classics-audit/ untracked داشت؛ وارد تغییرات محصول نشدند.
- Typecheck و Build اولیه Q پاس؛ Lint چهار هشدار قدیمی داشت. Source typecheck/lint نیز پاس شدند.
- baseline-tests.log یک baseline مستقل قابل اتکا نیست: اجرای آن با آماده‌سازی schema هم‌زمان شد؛ بنابراین ۱۱ شکست آن را نمی‌توان همگی قدیمی نامید. نتیجه معتبر، اجرای کامل بعد از اصلاح محیط است.
- مهاجرت‌های تاریخی Q روی DB خالی در 0013 به نبود HomeFeaturedBook برخورد کردند؛ این محدودیت bootstrap موجود ثبت شد و تاریخچه بازنویسی نشد.
- isolated DB با schema واقعی Drizzle، توابع canonical اصلی، pg_trgm، migration جستجو 0053 و trigger اصلی 0071 آماده شد. این‌ها جایگزین امنیتی یا Mock نیستند.
- Fixtures عمومی واقعی قفسه: ۱۰۰ CatalogBook، ۲۶۶ BookEdition و reading lists واقعی؛ حساب‌های خصوصی Q منتقل نشدند.
