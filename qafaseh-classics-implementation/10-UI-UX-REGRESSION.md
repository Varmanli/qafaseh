# رگرسیون UI و UX

| مورد | وضعیت | شاهد / محدودیت |
|---|---|---|
| Home desktop/mobile | بررسی بصری انجام شد | مقایسه با مرجع محلی؛ اصلاح تولید رنگ Tailwind |
| Tablet و RTL | بررسی نمونه انجام شد | Home در 768×1024، موبایل 390×844 |
| Theme | بررسی نمونه انجام شد | toggle روشن/تاریک و wrapper مشترک |
| Reader | PASS نمونه | بازشدن محتوا و بسته‌شدن با Escape |
| Family tree | PASS نمونه | zoom و جزئیات کیومرث |
| Gallery | PARTIAL | باز/بسته می‌شود؛ رسانه پرتره ناموجود/غیرقابل دسترسی |
| همه حالات animation/loading/error | NOT VERIFIED کامل | پوشش exhaustive ادعا نمی‌شود |
| pixel diff خودکار همه صفحات | NOT VERIFIED | بررسی دستی نمونه‌ها جای pixel diff نیست |
| Admin UI همه فرم‌ها در سه اندازه | NOT VERIFIED کامل | HTTP CRUD جدا بررسی شده است |

Source reference از clone خصوصی داخل Q و دیتابیس مستقل اجرا شد؛ منبع اصلی دست‌کاری نشد. CSS محتوایی scoped و توکن‌های یکتا به Tailwind معرفی شدند؛ parent Q admin باقی است و منوی داخلی Classics دیگر fixed روی آن نمی‌افتد.
