# گزارش Phase 3

دیتابیس نهایی runtime فقط Q است؛ adapter db صرفاً @/db را export می‌کند. هیچ query runtime به DB قدیمی نمی‌رود. ۱۴ جدول واقعی مبدأ در schema classics، همراه literary_worlds و literary_works قرار دارند. Character/Story به Work متصل‌اند؛ Work با FK اختیاری به CatalogBook و World با FK اختیاری به ReferenceItem مرتبط است. Edition میزبان با اثر ادبی یکی نشده است؛ لینک اختیاری بدون اثبات هویت پر نمی‌شود.

Auth، role و admin gate همان Q است؛ login مستقل S منتقل نشده است. S جدول کاربران مستقل ندارد و حسابی merge نشد. تمام مدیریت زیر /admin/classics/ferdowsi قرار دارد.

Storage مقصد از saveImageUpload قفسه استفاده می‌کند؛ object key جدید classics/ferdowsi/new/... و legacy copy زیر classics/ferdowsi/source/... است. داده اصلی URL دست‌نخورده نگه داشته می‌شود و resolver مسیر نمایشی را تبدیل می‌کند.

جستجوی مبدأ با داده واقعی حفظ و لینک جستجوی Classics به Q افزوده شده است؛ موتور جستجوی موازی پیچیده ساخته نشد. Compatibility layer برای URL قدیمی باقی می‌ماند؛ credential مبدأ فقط ابزار استخراج/کپی read-only دارد.

Story + children و Character + relations تراکنشی‌اند. Lineage assignment فقط lineage_id را تغییر می‌دهد. Cache بعد از mutation با expire:0 پاک می‌شود تا ویرایش بلافاصله بعد از ایجاد 404 نشود.
