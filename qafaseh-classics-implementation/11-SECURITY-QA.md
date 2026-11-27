# کنترل امنیت

HTML با DOMPurify و allowlist ادبی نمایش داده می‌شود؛ script، event handler، javascript URL و CSS خطرناک حذف می‌شوند. heading، mark، underline، image، verse breaks و alignment حفظ می‌شوند. SVG upload حفظ شده ولی script، animation، foreignObject و external reference آن حذف می‌شوند؛ فایل‌های اصلی منبع بازنویسی نمی‌شوند.

APIها از origin guard، actual streamed body limit و gate نقش Q استفاده می‌کنند. anonymous mutation=401، user=403 و cross-origin=403 در HTTP آزمایش شد. JSON غیرشیء 400 می‌دهد. Draft از API عمومی مخفی است. خطای RequestError status واقعی 400/413/415 را نگه می‌دارد.

XSS testهای HTML و SVG اجرا شده‌اند. JWT و test user فقط محیط ایزوله‌اند و بعد QA حذف می‌شوند. هیچ Secret در گزارش ثبت نشده است. نمونهٔ backup و snapshot private ignored است.

محدودیت: penetration test جامع، malware scanning همه فرمت‌ها و ممیزی security کل میزبان انجام نشده‌اند. CLI Next درباره آسیب‌پذیری نسخه نصب‌شده هشدار داده است؛ بررسی dependency security پیش از Production لازم است و در این ادغام ارتقا انجام نشد.
