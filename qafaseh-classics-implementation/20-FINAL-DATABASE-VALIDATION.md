# اعتبارسنجی دیتابیس

Dry-run مجدد تمام 197 رکورد در 14 جدول را با hash برابر و صفر conflict تأیید کرد؛ migration-dry-run.json و id-map.json شاهدند. migration QA در DB تازه 16 جدول ایجاد کرد و اجرای دوباره migrator دقیقاً دو ledger entry داشت. Production و Source هیچ write دریافت نکردند.
