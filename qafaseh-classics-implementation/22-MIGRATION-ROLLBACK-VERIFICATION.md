# Migration و Restore

node scripts/classics-migration-qa.mjs: PASS؛ دو بار migrator واقعی، 16 جدول، 2 ledger. node scripts/classics-backup.mjs --verify: PASS؛ dump تازه 398006 بایت در DB مستقل restore و شمارش شش جدول دامنه مقایسه شد. این تست معادل rollback کامل برنامه همراه smoke و migration دوباره پس از rollback نیست؛ چرخه کامل هنوز NOT VERIFIED است. دیتابیس ادغام حذف یا overwrite نشد.
