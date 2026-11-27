# بررسی Recovery

pg_isready روی 127.0.0.1:15439 اکنون accepting connections است. لاگ 2026-11-27 توقف نادرست قبلی، fsync از 11:40:46 تا 11:42:14، WAL redo، checkpoint و ready در 11:42:16 را ثبت می‌کند. end-of-WAL با invalid record length قبل از redo done دیده شد؛ Recovery موفق کامل شد. علت دقیق توقف فرایند پیشین از لاگ PostgreSQL قابل اثبات نیست؛ وقفه محیط با آن هم‌زمان بوده است. Cluster خصوصی با pg_ctl اجرا می‌شود و وابسته به سرویس عملیاتی Windows نیست. در این دور restart/reset/drop روی داده ادغام انجام نشد.

سه DB مجزا از pg_dump واقعی آماده شدند: ghafaseh_security_test، classics_perf_audit و classics_magazine_test. Backup قبل از ایجادشان ذخیره شد. guardهای خود تست‌ها تغییر نکرده‌اند.
