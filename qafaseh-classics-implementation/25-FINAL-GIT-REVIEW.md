# Git review

شاخه codex/classics-integration. کد و migration و ابزارها در commit 39890a178b366fe913d54393dfe1b3bcd63cc32b ثبت شدند. git diff --cached --check پس از رفع whitespace موفق بود. env، snapshot خصوصی، backup و runtime uploads ignored هستند. artifacts و qafaseh-classics-audit از قبل untracked بودند و وارد commit محصول نشدند. Push/Merge/Deploy انجام نشد.


اصلاحات نهایی fallback، replay/rollback smoke و کنترل artifact در commit 4b27f6d ثبت شد. npm postbuild و runner مستقیم هر دو مسیرهای خصوصی را از traces و standalone حذف می‌کنند. Build با Turbopack و بررسی اضافی webpack موفق شد؛ فرمان پیش‌فرض Build همچنان next build است.
