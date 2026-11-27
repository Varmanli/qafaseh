# Phase 3.5 — یکپارچه‌سازی برند و UX

وضعیت فنی Phase 3.5: **TECHNICALLY VERIFIED**؛ پذیرش بصری: **PENDING MANUAL VISUAL QA**.

## مبنا و دامنه

شروع از d13f326 در codex/classics-integration؛ baseline فنی 459 PASS / 0 FAIL / 0 SKIP، HTTP 77 و 197 رکورد با hash برابر. از PublicShell، SiteHeader/Footer، UserMenu، navigation settings، ThemeProvider، تنظیمات حساب، ConfirmProvider و ساختار واقعی CMS قفسه استفاده شد. هیچ migration/schema/اثر ادبی تازه ایجاد نشد.

## Header و حساب

یک نوار باریک در همان Header هنری اضافه شد؛ Header بزرگ دوم ساخته نشد. قفسه و قفسه کهن لینک بازگشت دارند؛ لوگوتایپ شاهنامه‌سرا و پنج مسیر محلی حفظ‌اند. Session از getCurrentUser در layout سرور خوانده و فقط name/email/image/username و مجوز نمایشی admin به UserMenu مشترک ارسال می‌شود؛ کنترل مجوز سرور قبلی باقی است. مهمان به Login Q با return path و query می‌رود. منوی موبایل با Escape بسته و در حالت بسته hidden است؛ aria-current صفحه صحیح را مشخص می‌کند.

## Footer و برند

قاب و تزئینات طلایی/لاجوردی حفظ شد؛ متن هویت «شاهنامه‌سرا، جهان فردوسی در قفسه کهن؛ بخشی از پلتفرم فرهنگی قفسه» اضافه شد. لینک بازگشت و حقوق/حریم خصوصی/پشتیبانی از Navigation مرکزی Q دریافت می‌شوند. Copyright مستقل بازنشسته شد.

## Theme و Typography

Provider یا storage جدیدی ساخته نشد؛ کنترل‌های source ThemeToggle و AdminThemeToggle حذف شدند. ClassicsWorld مصرف‌کننده ThemeProvider قفسه است. Theme از تنظیمات حساب مرکزی قابل تغییر است؛ قفسه فعلی فقط light/dark دارد و System Theme تازه ساخته نشد. UI نوار پلتفرم از Vazir میزبان استفاده می‌کند؛ Vazirmatn ادبی برای تیتر، روایت و هویت هنری حفظ شد. آزمون React/DOM persistence و sync اجرا شده؛ flash/contrast و hydration بصری در مرورگر هنوز NOT VERIFIED است.

## بازنشستگی استقلال اضافی

منوی تماس، فرم تماس مستقل و تنظیمات ثابت نام/توضیح سایت حذف شدند. مسیر قدیمی تماس با 307 به /contact می‌رود و POST مستقل 410 همراه supportUrl می‌دهد. GET و مدیریت تاریخچه تماس با admin gate حفظ است؛ هیچ پیام یا رکوردی حذف نشد. کنترل‌های login/logout و sidebar مستقلِ استفاده‌نشده از chrome داخلی CMS حذف شدند؛ sidebar، حساب و Theme میزبان باقی‌اند. در DB آزمایشی صفحات استاندارد مرکزی Q با ensureDefaultStaticPages خود میزبان و onConflictDoNothing آماده شدند تا /contact روی DB ایزوله 404 نباشد؛ Production تغییری نکرد.

## اشتراک UI و عناصر حفظ‌شده

UserMenu، ConfirmDialog (پنج جریان حذف) و Toast مرکزی استفاده می‌شوند. منطق ذخیره، اعتبارسنجی و مجوزهای قبلی تغییر نکردند. Hero، تصویرسازی، کارت‌های شخصیت/روایت، Reader، Tree، Lightbox، editor و کنترل‌های هنری حفظ شدند؛ بازنویسی مکانیکی dropdown/pagination یا CMS انجام نشد. Fallback شش رسانه همان نگاره مشخص قبلی است؛ هیچ تلاش بازیابی تازه انجام نشد.

## ساختار نهایی

AppProviders Q → ClassicsPlatformProvider (Session و Navigation سریال‌پذیر) → ClassicsWorld (توکن هنری، Theme مرکزی) → SiteLayoutClient (Header یکپارچه، محتوای جهان، Footer هنری/مرکزی). در Reader همان SiteChromeProvider حالت immersive را کنترل می‌کند. AdminLayout Q → ClassicsWorld → chrome افقی محتوایی؛ از Parent Q برای Auth/Sidebar/Theme استفاده می‌شود. /classics همان Preview موقت است؛ Landing Phase 4 ساخته نشد.

## جستجو

جستجوی قفسه /search است و جستجوی جهان /classics/ferdowsi/search. برچسب‌ها جدا هستند. موتور global جدید یا ادغام گسترده indexها ساخته نشد؛ لینک ارتباطی قبلی در Search Q باقی است.

## QA و محدودیت محیط

Browser tool در نخستین تلاش پیش از اتصال با خطای failed to write kernel assets / path not found متوقف شد. آزمون بصری و responsive واقعی در این دور PASS نیست؛ راهنمای دستی 28 به‌روز و محیط محلی روی 3100 آماده است. Typecheck، Lint، Build، Regression، HTTP، Navigation، Auth و Theme sync با شواهد log پس از پایان اجرا به این گزارش افزوده می‌شوند.

## Phase 4 و انتشار

Phase 4 آغاز نشده و این تغییر به معنی تأیید انتشار Production نیست. Source S و Production دست‌نخورده‌اند؛ Push/Merge/Deploy انجام نشده است. شش رسانه Known Issue غیرمسدودکننده‌اند.

## نتیجه نهایی آزمون‌ها

| بررسی | نتیجه | شاهد |
|---|---|---|
| Regression کامل با همه opt-inها | 460 PASS / 0 FAIL / 0 SKIP | final-test.log |
| HTTP، Navigation، Auth و تماس مرکزی | 84 PASS / 0 FAIL | http-qa.json |
| Theme synchronization | PASS در React/DOM | lib/classics/theme-sync.test.ts و full regression |
| Storage local upload/head/copy/delete | PASS | lib/server/local-upload.test.ts |
| Typecheck | PASS | final-typecheck.log |
| Lint | صفر Error، چهار Warning قبلی | final-lint.log |
| Production Build محلی | PASS | final-build.log |
| تطبیق 197 رکورد / 14 جدول | hash برابر و صفر conflict | migration-dry-run.json |
| Browser/Responsive/Visual | NOT VERIFIED در این دور | محدودیت ابزار؛ راهنمای 28 |

تلاش نخست آزمون مدیریت، باقی‌ماندن فیلد هویت قدیمی را آشکار کرد و همان بلوک حذف شد. یک درخواست HTTP در زمان hot reload اتصال ناموفق داشت؛ اجرای نهایی پس از آماده‌شدن محیط بدون شکست بود. Build در کپی فایل متغیر PostgreSQL زیر پوشه runtime خصوصی شکست خورد؛ کنترل Trace با lifecycle hook مستند Next (runAfterProductionCompile) به قبل از standalone assembly منتقل شد. پس از آن Build موفق و شمارش private trace پس از بسته‌بندی صفر بود. هیچ رکورد اصلی حذف یا بازنویسی نشد.

## Commitها و تحویل

- 8453ccf: برند، Header/Footer، Account Menu، Theme، پشتیبانی مرکزی و UX مشترک.
- 7b79558: پیشگیری از ورود داده‌های runtime خصوصی به بسته standalone و پوشش آزمون Storage.

محیط Q روی http://127.0.0.1:3100/classics/ferdowsi و مرجع روی http://127.0.0.1:3101 فعال‌اند؛ ورود آزمایشی مدیریت و دستورهای اجرا در راهنمای 28 است. امضای پذیرش بصری با مالک محصول است؛ هیچ viewport یا screenshot اجرا‌نشده PASS نیست.
