# تعیین تکلیف آزمون‌های Skip

علت هر هشت Skip فقدان متغیر opt-in است، نه شکست assertion. پیش‌نیازها باید روی DB آزمایشی مجزا و مطابق guard خود آزمون فراهم شوند. هیچ Skip حذف نشده است. نتیجه اجرای مجدد هنوز NOT VERIFIED است.

| فایل | قابلیت | پیش‌نیاز | اهمیت |
|---|---|---|---|
| lib/auth/phone-signup-db.test.ts | ثبت‌نام امن و phone verification | SECURITY_TEST_DATABASE_URL | بحرانی |
| lib/auth/security-db.test.ts | تراکنش امنیتی و رقابت | SECURITY_TEST_DATABASE_URL | بحرانی |
| lib/auth/sms-otp-db.test.ts | OTP و اتصال حساب | SECURITY_TEST_DATABASE_URL | بحرانی |
| lib/blog/category-covers-db.test.ts | مجله و cover | MAGAZINE_TEST_DATABASE_URL | رگرسیون |
| lib/book/discovery-array-db.test.ts | آرایه نویسنده در مقیاس 20k | PERFORMANCE_TEST_DATABASE_URL | کارایی |
| lib/book/similar-books-service.test.ts | کاندیدهای توصیه کتاب | RUN_BOOK_DB_TESTS=1 | رگرسیون |
| lib/cache/public-queries-db.test.ts | حریم خصوصی و جستجوی عمومی | PERFORMANCE_TEST_DATABASE_URL | امنیت و رگرسیون |
| lib/social/comments-api.test.ts | Auth و CRUD کامنت HTTP | COMMENTS_TEST_BASE_URL و DATABASE_URL | امنیت و رگرسیون |

سه آزمون SECURITY نام دیتابیس ghafaseh_security_test را الزام می‌کنند؛ تست‌های performance نام شامل perf_audit می‌خواهند. از اتصال این تست‌ها به DB اصلی ادغام جلوگیری می‌شود. در شروع این دور، cluster محلی خاموش بود و بازیابی عادی PostgreSQL آغاز شد.

نتیجه نهایی: هر هشت آزمون با opt-in واقعی اجرا شدند. Full regression: 458 PASS / 0 FAIL / 0 SKIP، شاهد final-test.log. نخستین تلاش comments API پیش از آماده‌شدن وب‌سرور fetch failed داشت؛ پس از راه‌اندازی واقعی سرور، در regression نهایی PASS شد. Guardها تغییر نکردند.
