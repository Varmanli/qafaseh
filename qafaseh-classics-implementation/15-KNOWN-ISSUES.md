# موارد باقی‌مانده

۱. شش ارجاع رسانه دسترسی تأییدشده ندارند؛ گزارش manifest و additional-media-access را ببینید. سه فایل ابتدا NoSuchKey داشتند و سه فایل اضافی در source fields بدون Media row بودند. حذف یا جایگزینی جعلی انجام نشده است.

۲. Browser parity جامع تمام فرم‌ها/حالات و performance load benchmark هنوز NOT VERIFIED کامل است؛ وضعیت دقیق در گزارش 10.

۳. bootstrap تاریخی Q از DB خالی در 0013 متوقف می‌شود؛ schema واقعی و triggerهای اصلی برای محیط ایزوله استفاده شد. دو migration جدید مستقل با Drizzle migrator روی public schema واقعی آزموده شدند.

۴. نسخه Next نصب‌شده هشدار امنیتی CLI دارد؛ پیش از هر انتشار بررسی امنیت وابستگی‌ها لازم است. Production readiness ادعا نمی‌شود.

۵. author/catalog linkage nullable تا اثبات هویت خالی است. Collision واقعی username classics پیش از انتشار باید بررسی شود.

۶. رسانه، env، snapshot، reference clone و backup ignored هستند؛ Git به‌تنهایی کل محیط داده را حمل نمی‌کند. Pipeline برای بازتولید لازم است.
