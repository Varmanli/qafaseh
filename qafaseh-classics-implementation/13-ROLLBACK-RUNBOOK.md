# اجرای محلی و بازگشت

تمام دستورها از ریشه Q اجرا شوند. PostgreSQL نصب‌شده: C:/Program Files/PostgreSQL/17/bin؛ cluster خصوصی: .local-upload-metadata/classics-runtime/pgdata.

```powershell
& 'C:/Program Files/PostgreSQL/17/bin/pg_ctl.exe' -D '.local-upload-metadata/classics-runtime/pgdata' status
# فقط اگر متوقف است:
& 'C:/Program Files/PostgreSQL/17/bin/pg_ctl.exe' -D '.local-upload-metadata/classics-runtime/pgdata' -l '.local-upload-metadata/classics-runtime/postgres.log' -o '-p 15439 -h 127.0.0.1' start
node scripts/classics-dev.mjs
```

Preview: http://127.0.0.1:3100/classics/ferdowsi ؛ مدیریت: http://127.0.0.1:3100/admin/classics/ferdowsi (session ادمین Q لازم است). env اختصاصی از قبل خصوصی تهیه شده؛ .env اصلی را برای اجرای این محیط جایگزین نکنید.

```powershell
node scripts/classics-extract.mjs
node scripts/classics-migrate.mjs
node scripts/classics-migrate.mjs --apply
node scripts/classics-copy-media.mjs
node scripts/classics-qa.mjs
node scripts/classics-migration-qa.mjs
node scripts/classics-backup.mjs --verify
node scripts/classics-checks.mjs
```

Extract به مبدأ محلی READ ONLY وصل می‌شود؛ apply فقط DB دقیق guardشده را می‌پذیرد. Backup metadata در .local-upload-metadata/classics-runtime/backups/last-backup.json است. --verify فایل dump را در DB جدید restore و شمارش را مقایسه می‌کند؛ DB اصلی را overwrite نمی‌کند.

Rollback برنامه: فرایند Preview را با Ctrl+C متوقف و CLASSICS_ENABLED را در env اختصاصی false کنید. داده دامنه را حذف نکنید. برای بازیابی داده از backup، ابتدا --verify برای restore در DB تازه اجرا و مقصد را دستی پس از مقایسه انتخاب کنید؛ هیچ فرمان drop/recreate روی DB اصلی ارائه یا اجرا نشده است.

۰۰۸۰ و ۰۰۸۱ additive هستند؛ rollback دیتابیس با restore یا بازگشت کد سازگار است. bootstrap عمومی تاریخچه Q روی DB کاملاً خالی هنوز محدودیت قدیمی 0013 دارد؛ از migration QA که schema واقعی public را clone می‌کند برای تأیید دو migration جدید استفاده شود. مهاجرت‌های جدید در محیط اصلی آزمایش به‌صورت SQL کنترل‌شده اعمال شدند؛ ledger آن bootstrap معادل تاریخچه کامل Production ادعا نمی‌شود.


چرخه کامل آزموده‌شده: node scripts/classics-migration-qa.mjs. این ابزار backup قبل، migration، restore به مقصد جدید، smoke برنامه با flag خاموش، replay migration و smoke با flag روشن را انجام می‌دهد. Backup یا دیتابیس جاری حذف نمی‌شود. برای build از npm run build یا runner استفاده شود تا کنترل postbuild حتماً اجرا شود.
