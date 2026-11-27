# راهنمای تحویل Manual Visual QA

وضعیت فنی: **TECHNICALLY VERIFIED**

وضعیت پذیرش کلی: **PENDING MANUAL VISUAL QA**

طبق تصمیم مالک، عملیات تکمیلی Phase 1–3 در همین Checkpoint متوقف شد. QA بصری نهایی با مالک محصول است؛ هیچ بررسی اجرا‌نشده PASS نیست. Phase 4 آغاز نشده است.

## اجرای محلی

محیط حاضر روی همین رایانه آماده است: PostgreSQL مستقل در 127.0.0.1:15439، مقصد در پورت 3100 و clone مرجع در پورت 3101. فرایندها وابسته به نشست‌اند؛ پس از خاموش‌شدن سیستم یا پایان نشست ممکن است نیاز به اجرای مجدد دستورها باشد. Redis، Docker یا S3 نوشتنی برای این Preview لازم نیست؛ تصویرهای منتقل‌شده از دیسک محلی سرو می‌شوند.

PowerShell اول:

```powershell
Set-Location -LiteralPath 'C:/Users/amirhosein/Desktop/Project/multi-project-deploy/ghafaseh'
& 'C:/Program Files/PostgreSQL/17/bin/pg_isready.exe' -h 127.0.0.1 -p 15439
& 'C:/Program Files/PostgreSQL/17/bin/pg_ctl.exe' -D '.local-upload-metadata/classics-runtime/pgdata' status
```

فقط اگر cluster خاموش است، یک بار اجرا کنید؛ هنگام Recovery منتظر بمانید و start/restart را تکرار نکنید:

```powershell
& 'C:/Program Files/PostgreSQL/17/bin/pg_ctl.exe' -D '.local-upload-metadata/classics-runtime/pgdata' -l '.local-upload-metadata/classics-runtime/postgres.log' -o '-p 15439 -h 127.0.0.1' -t 600 start
```

در دو پنجره PowerShell جدا، هر دو از ریشه Q:

```powershell
Set-Location -LiteralPath 'C:/Users/amirhosein/Desktop/Project/multi-project-deploy/ghafaseh'
node scripts/classics-dev.mjs
```

```powershell
Set-Location -LiteralPath 'C:/Users/amirhosein/Desktop/Project/multi-project-deploy/ghafaseh'
node scripts/classics-reference.mjs
```

اگر پورت از قبل Listen است، فرایند دوم اجرا نکنید. این اسکریپت‌ها env اختصاصی و DB مستقل را انتخاب می‌کنند؛ npm run dev به‌تنهایی قرارداد این محیط ایزوله نیست. در صورت توقف CLI فقط برای نمایش هشدار نسخه Next، همان دستور را یک بار تکرار کنید؛ dependency upgrade برای Manual QA لازم نیست. هیچ npm install، migration، extract، import یا test برای بازکردن محیط حاضر لازم نیست. لاگ DB در .local-upload-metadata/classics-runtime/postgres.log است.

## ورود مدیریت

[ورود ادمین Q](http://127.0.0.1:3100/auth/login?redirect=%2Fadmin%2Fclassics%2Fferdowsi)

اطلاعات حساب موجودِ QA در فایل خصوصی C:/Users/amirhosein/Desktop/Project/multi-project-deploy/ghafaseh/.local-upload-metadata/classics-runtime/manual-qa-access.txt قرار دارد؛ داخل Git یا گزارش کپی نشده است. فقط برای DB ایزوله است و نباید در Production استفاده شود. حساب‌های واقعی قفسه به این DB کپی نشده‌اند. ورود مرجع S در http://127.0.0.1:3101/admin/login با قرارداد مستقل مبدأ است؛ حساب QA قفسه در مرجع معتبر نیست.

## تمام صفحات عمومی مقصد

| صفحه | URL |
|---|---|
| درگاه Classics | [باز کردن](http://127.0.0.1:3100/classics) |
| خانه شاهنامه | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi) |
| درباره | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/about) |
| تماس | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/contact) |
| آرشیو شخصیت‌ها | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters) |
| آرشیو روایت‌ها | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/stories) |
| تبارنامه تعاملی | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/lineage) |
| جستجو | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/search) |
| جستجوی کیومرث | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/search?q=%DA%A9%DB%8C%D9%88%D9%85%D8%B1%D8%AB) |
| شخصیت: گرمایل و ارمایل | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%DA%AF%D8%B1%D9%85%D8%A7%DB%8C%D9%84-%D9%88-%D8%A7%D8%B1%D9%85%D8%A7%DB%8C%D9%84) |
| شخصیت: برمایه | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D8%A8%D8%B1%D9%85%D8%A7%DB%8C%D9%87) |
| شخصیت: فرانک | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D9%81%D8%B1%D8%A7%D9%86%DA%A9) |
| شخصیت: آبتین | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D8%A2%D8%A8%D8%AA%DB%8C%D9%86) |
| شخصیت: کاوه | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%DA%A9%D8%A7%D9%88%D9%87) |
| شخصیت: شهرناز | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D8%B4%D9%87%D8%B1%D9%86%D8%A7%D8%B2) |
| شخصیت: ارنواز | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D8%A7%D8%B1%D9%86%D9%88%D8%A7%D8%B2) |
| شخصیت: مرداس | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D9%85%D8%B1%D8%AF%D8%A7%D8%B3) |
| شخصیت: ضحاک | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D8%B6%D8%AD%D8%A7%DA%A9) |
| شخصیت: جمشید | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D8%AC%D9%85%D8%B4%DB%8C%D8%AF) |
| شخصیت: طهمورث | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D8%B7%D9%87%D9%85%D9%88%D8%B1%D8%AB) |
| شخصیت: هوشنگ | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D9%87%D9%88%D8%B4%D9%86%DA%AF) |
| شخصیت: سیامک | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D8%B3%DB%8C%D8%A7%D9%85%DA%A9) |
| شخصیت: فریدون | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%D9%81%D8%B1%DB%8C%D8%AF%D9%88%D9%86) |
| شخصیت: کیومرث | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/characters/%DA%A9%DB%8C%D9%88%D9%85%D8%B1%D8%AB) |
| روایت: کیومرث؛ نخستین پادشاه | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/stories/%DA%A9%DB%8C%D9%88%D9%85%D8%B1%D8%AB-%D9%86%D8%AE%D8%B3%D8%AA%DB%8C%D9%86-%D9%BE%D8%A7%D8%AF%D8%B4%D8%A7%D9%87) |
| روایت: هوشنگ؛ آغاز تمدن | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/stories/%D9%87%D9%88%D8%B4%D9%86%DA%AF-%D8%A2%D8%BA%D8%A7%D8%B2-%D8%AA%D9%85%D8%AF%D9%86) |
| روایت: طهمورث؛ دیوبند | [باز کردن](http://127.0.0.1:3100/classics/ferdowsi/stories/%D8%B7%D9%87%D9%85%D9%88%D8%B1%D8%AB-%D8%AF%DB%8C%D9%88%D8%A8%D9%86%D8%AF) |

Reader بخشی از هر صفحه روایت است و URL جدا ندارد. Gallery در صفحه شخصیت و بخش چندرسانه‌ای/پرتره باز می‌شود؛ روابط در tabs شخصیت و Tree دیده می‌شوند. /lineages/approved یک endpoint داده است، نه صفحه مستقل: http://127.0.0.1:3100/classics/ferdowsi/lineages/approved . Sitemap آزمایشی: http://127.0.0.1:3100/classics/sitemap.xml؛ خالی‌بودن آن با public-index خاموش عمدی است. صفحه ناموجود نمونه: http://127.0.0.1:3100/classics/ferdowsi/stories/manual-qa-missing-page .

## تمام صفحات مدیریت

| صفحه | URL |
|---|---|
| داشبورد | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi) |
| شخصیت‌ها | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters) |
| ایجاد شخصیت | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/new) |
| روایت‌ها | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/stories) |
| ایجاد روایت | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/stories/new) |
| تبارنامه‌ها | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/lineages) |
| ایجاد تبارنامه | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/lineages/new) |
| پیام‌ها | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/contact-messages) |
| تنظیمات، محتوای منتخب و Hero | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/settings) |
| ویرایش گرمایل و ارمایل | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/2f978adc-0acb-4333-8111-0523af6d3055/edit) |
| ویرایش برمایه | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/a61496d3-54c1-4bda-b534-ee7ff97a40bb/edit) |
| ویرایش فرانک | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/55c807a7-2a41-46a3-9b14-99e583321293/edit) |
| ویرایش آبتین | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/90817bd2-44c8-454c-9f1b-41cd203dbb27/edit) |
| ویرایش کاوه | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/2f4f7b05-077e-417b-9e57-b4452f224cc3/edit) |
| ویرایش شهرناز | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/07b544e6-8182-4360-a67c-58e01cb804a8/edit) |
| ویرایش ارنواز | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/d5ec2117-fc4e-48dd-81f5-1d1887edaa44/edit) |
| ویرایش مرداس | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/62404ac4-dfd4-44d2-8f27-fbcf52da8751/edit) |
| ویرایش ضحاک | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/1f58abf6-b31a-4a33-b86f-4ed1c78bb47c/edit) |
| ویرایش جمشید | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/6719c45e-441e-4f02-b571-18e6ade231fb/edit) |
| ویرایش طهمورث | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/85a7a447-451d-4191-b323-1d2c8556cf17/edit) |
| ویرایش هوشنگ | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/a6362523-5197-4ae0-a0c7-f9b82985303d/edit) |
| ویرایش سیامک | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/bf0ab309-ce91-489d-82e9-5814ea8db4db/edit) |
| ویرایش فریدون | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/9c1970d5-f31b-44fe-8cc1-760acc9cf322/edit) |
| ویرایش کیومرث | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/characters/4ddb72f3-32d4-45af-a788-cff61c114485/edit) |
| ویرایش کیومرث؛ نخستین پادشاه | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/stories/zal-rudabeh-seed/edit) |
| ویرایش هوشنگ؛ آغاز تمدن | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/stories/548892ba-6dd3-4300-9570-e4b37226e369/edit) |
| ویرایش طهمورث؛ دیوبند | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/stories/726227f4-5a1f-4e11-8a81-eb80af7d0970/edit) |
| ویرایش تبارنامه پیشدادیان | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/lineages/lineage-pishdadian/edit) |
| ویرایش تبارنامه دوران ضحاک | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/lineages/lineage-دوران-ضحاک/edit) |
| ویرایش تبارنامه مردم ایران | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/lineages/lineage-مردم-ایران/edit) |
| ویرایش تبارنامه تازیان | [باز کردن](http://127.0.0.1:3100/admin/classics/ferdowsi/lineages/lineage-تازیان/edit) |

مدیریت روابط و رسانه در فرم شخصیت/روایت و تنظیمات موجود است؛ صفحه CMS جدا و ساختگی برای آن‌ها ساخته نشده است. پیام تماس واقعی خصوصی است؛ از آن در screenshot قابل اشتراک استفاده نشود.

## مقایسه مبدأ و مقصد

مرجع: http://127.0.0.1:3101/ ؛ مقصد: http://127.0.0.1:3100/classics/ferdowsi . نسخه مرجع از clone خصوصی داخل Q اجرا شده و به DB مستقل shahname_classics_reference متصل است؛ سورس اصلی S تغییر نمی‌کند. برای هر لینک عمومی مقصد، پیشوند /classics/ferdowsi را حذف کنید تا مسیر متناظر مرجع به دست آید. /classics در مبدأ معادل ندارد.

| اندازه | Viewport پیشنهادی |
|---|---|
| Mobile | 390 × 844 |
| Tablet | 768 × 1024 |
| Desktop | 1440 × 900 |

دو تب مرجع/مقصد را با Zoom مرورگر 100٪، اندازه یکسان، Theme یکسان و scroll یکسان باز کنید. در ابزار Responsive مرورگر ابتدا خانه، سپس یک روایت، یک شخصیت، Tree، Gallery و Search را مقایسه کنید؛ بعد صفحات باقی‌مانده جدول را مرور کنید. پس از تمام‌شدن انیمیشن ابتدایی screenshot بگیرید؛ حالت حین انیمیشن را با حالت نهایی مقایسه نکنید. Light و Dark را جدا بررسی کنید؛ Theme مبدأ و مقصد از نظر ذخیره preference مستقل‌اند. برای بررسی تغییر مسیر، از Home قفسه به Classics و دوباره به Home برگردید.

Screenshotها را در .local-upload-metadata/classics-runtime/manual-visual-qa/screenshots ذخیره کنید؛ نام پیشنهادی: source-home-390-dark.png و target-home-390-dark.png. برای Reader/Lightbox/Tree نیز حالت باز، حالت تمام‌صفحه و حالت بسته را ثبت کنید. تصاویر حساب‌ها یا پیام خصوصی را پیش از اشتراک حذف/محو کنید.

## چک‌لیست دستی

همه موارد زیر در این تحویل **PENDING** هستند؛ فقط مالک پس از مشاهده نتیجه را ثبت کند.

- [ ] خانه: Hero، تصویر فردوسی، عنوان طلایی، دکمه‌ها، انیمیشن، کارت‌ها و فاصله‌گذاری با مرجع یکسان/قابل قبول است.
- [ ] Header و Footer: لوگوها، active link، منوی موبایل، جستجو، بازگشت به بالا و لینک‌ها سالم‌اند؛ overflow افقی ناخواسته وجود ندارد.
- [ ] فونت فارسی، وزن‌ها، اعداد، RTL، خط‌شکنی، ارتفاع خطوط و کنتراست Light/Dark مناسب‌اند.
- [ ] آرشیو شخصیت‌ها و روایت‌ها: جستجو، filter/sort، صفحه‌بندی، Empty State و بازگشت به فهرست کار می‌کنند.
- [ ] شخصیت: معرفی، ویژگی، دستاورد، بیت، روابط، تبارنامه، روایت مرتبط و چندرسانه‌ای درست نمایش داده می‌شوند.
- [ ] داستان: ترتیب بخش‌ها، تصویرها، HTML، نقل قول، لینک شخصیت و روایت‌های مرتبط حفظ شده است.
- [ ] Reader: بازشدن، ناوبری بخش‌ها، تغییر اندازه متن، اسکرول، حالت نمایش و بستن با Escape و بازگشت focus/scroll درست است.
- [ ] Tree: zoom، pan، fit/reset، باز/بستن شاخه، filter/search، جزئیات شخصیت و لینک‌ها سالم‌اند؛ export را روی داده آزمایشی بررسی کنید.
- [ ] Gallery: باز/بسته‌شدن، Escape، zoom، fullscreen و پیمایش کار می‌کنند؛ تصویر ناموجود Fallback صریح دارد.
- [ ] شش Fallback در کارت، جزئیات، Tree و Lightbox تصویر شکسته ایجاد نمی‌کنند و ابعاد/فاصله‌ها ثابت می‌مانند.
- [ ] Search: نام فارسی کیومرث و نام ناموجود را امتحان کنید؛ لینک نتایج به مقصد namespaced می‌رود.
- [ ] درباره و تماس: typography، فرم، validation و پیام خطا/موفقیت مناسب‌اند؛ ارسال تماس فقط در همین DB محلی است.
- [ ] Loading: با شبکه کند مرورگر، skeleton/loader و جلوگیری از پرش Layout بررسی شود؛ پس از آزمون throttling خاموش شود.
- [ ] Error/Empty: صفحه ناموجود، جستجوی بدون نتیجه و media ناموجود صفحه را نمی‌شکنند؛ صفحه 404 واقعی مشاهده شود.
- [ ] مدیریت: ورود/خروج Q، منوی افقی Classics و drawer میزبان در سه اندازه قابل استفاده‌اند.
- [ ] فرم شخصیت/روایت: انتخاب شخصیت، اضافه/حذف بخش، Rich Text، preview تصویر، validation، focus و دکمه ذخیره بررسی شوند.
- [ ] ایجاد/ویرایش/حذف فقط روی رکورد تازه با عنوان [MANUAL QA] انجام شود؛ رکوردهای اصلی مهاجرت‌یافته تغییر نکنند.
- [ ] تبارنامه، روابط، تنظیمات، Hero و انتخاب‌های صفحه اصلی در CMS قابل استفاده‌اند؛ قبل از تغییر تنظیمات از مقدار قبلی یادداشت/تصویر بگیرید.
- [ ] Home، Search، کتاب‌ها، مراجع و پنل اصلی Q پس از خروج از Classics تغییر ظاهری ناخواسته ندارند.
- [ ] کیبورد Tab، focus قابل مشاهده، Escape و عدم گیرکردن focus در Reader/Gallery/menu بررسی شود.

## تفاوت‌های عمدی با مبدأ

- URL عمومی زیر /classics/ferdowsi و مدیریت زیر /admin/classics/ferdowsi است؛ /classics فقط Preview ساده مسیریابی است.
- Auth، نقش و ورود/خروج مدیریت از Q می‌آید؛ login مستقل S در مقصد وجود ندارد.
- Sidebar اصلی Q باقی است؛ ناوبری داخلی CMS شاهنامه برای جلوگیری از هم‌پوشانی افقی شده است. هویت بصری و فرم‌های محتوایی منتقل شده‌اند.
- Theme از Provider قفسه به wrapper ادبی متصل است؛ تنظیم Theme مقصد با سایر صفحات Q مشترک است.
- شش تصویر ناموجود نگاره صریح لاجوردی/طلایی دارند؛ این نگاره فایل اصلی یا تصویر تولیدشده جایگزین معرفی نمی‌شود.
- HTML و SVG نمایش/آپلود با allowlist پاک‌سازی می‌شوند؛ script، handler و محتوای فعال خطرناک حفظ نمی‌شوند.
- Canonical/metadata و storage URL متعلق به میزبان است؛ Preview فعلاً noindex و sitemap انتشار غیرفعال است.
- Dev Tools badge و تفاوت Next نسخه مرجع/مقصد متعلق به محیط Development است؛ جزو UI نهایی محصول نیست.

## مشکلات شناخته‌شده و وضعیت پذیرش

- شش رسانه Known Issue غیرمسدودکننده‌اند؛ فهرست entity/key در گزارش 17 و media-manifest.json است. بازیابی آن‌ها ادامه داده نمی‌شود.
- Fallback در این Checkpoint تست فنی دارد، اما تأیید بصری آن در همه اندازه‌ها هنوز با مالک است. هنگام بازیابی احتمالی آینده، فهرست image-fallback.ts نیز باید به‌روز شود.
- مجموعه screenshot و مقایسه تازه 390/768/1440 اجرا نشده؛ هیچ نتیجه بصری جدید PASS نیست.
- کنتراست لوگوی بالای پنل Q در حالت روشن و عرض در دسترس فرم‌ها در صفحه Desktop را به‌طور ویژه بررسی کنید؛ این‌ها موارد نیازمند تأیید دستی‌اند، نه Regression اثبات‌شده جدید.
- ابزار Browser/Computer Use پیش از اتصال با خطای محیطی مسیر فایل متوقف شد؛ Reset نیز مؤثر نبود. این محدودیت ثبت و تلاش بیشتر متوقف شد.

## ثبت نتیجه مالک

برای هر مورد: صفحه، viewport، Theme، رفتار مورد انتظار، رفتار مشاهده‌شده، screenshot مبدأ/مقصد، شدت و نتیجه (PASS / ISSUE / NOT CHECKED) را ثبت کنید. نتیجه کلی فقط پس از امضای مالک تغییر کند.

آخرین شواهد فنی، بدون تکرار در این تحویل: 459 PASS / 0 FAIL / 0 SKIP؛ HTTP 77 PASS؛ داده 197 رکورد با hash برابر؛ Migration/Restore/Replay و Smoke برنامه PASS؛ Build و Typecheck موفق؛ Lint چهار warning قبلی. Staging/Production آزموده و تأیید نشده‌اند.

نکته مرجع: اگر تصاویر وابسته به S3 در نسخه مرجع به‌دلیل شبکه بارگذاری نشدند، آن مورد را محدودیت دسترسی مرجع ثبت کنید؛ با Regression طراحی مقصد یکی نگیرید. هیچ فایل مبدأ برای این تحویل تغییر نکرده است.

## به‌روزرسانی Phase 3.5 — معیار دستی جدید

Header اکنون یک نوار ظریف «قفسه ← قفسه کهن / جهان فردوسی» داخل همان قاب هنری دارد. منوی حساب از قفسه است؛ جستجوی متنی قفسه سراسری و آیکن جستجوی شاهنامه محلی است. Theme Toggle اختصاصی حذف شده؛ Theme را از /settings/account تغییر دهید و به جهان برگردید. /classics/ferdowsi/contact دیگر صفحه مستقل نیست و به /contact هدایت می‌شود. پیام‌های قدیمی در CMS نگهداری شده‌اند؛ ارسال جدید به API قدیمی 410 می‌گیرد.

- [ ] در 390، 768 و 1440 پیکسل، نوار برند و منوی حساب بدون wrap یا overlap نامناسب باشند.
- [ ] تغییر Theme در حساب قفسه با ورود به Classics حفظ شود؛ flash بصری را دستی بررسی کنید.
- [ ] ورود از صفحه جستجو مسیر و query را حفظ کند و منوی حساب مشترک نمایش داده شود.
- [ ] فقط Navigation محلیِ مطابق صفحه فعال باشد؛ خانه در تمام زیرصفحات active نباشد.
- [ ] در Reader، Header جهانی/محلی با immersive mode پنهان و هنگام بستن بازیابی شود.
- [ ] Dialog حذف و Toast خطای خروجی Tree متعلق به زیرساخت قفسه و از نظر کیبورد قابل استفاده باشند.
- [ ] Footer هویت قفسه کهن و لینک‌های حقوقی/پشتیبانی مرکزی را نمایش دهد؛ تماس مستقل وجود نداشته باشد.

همه موارد این فهرست PENDING MANUAL VISUAL QA هستند.

نتیجه فنی Phase 3.5: Regression 460 PASS / 0 FAIL / 0 SKIP و HTTP 84 PASS؛ Typecheck/Build موفق و Lint چهار هشدار قبلی. این اعداد تأیید بصری محسوب نمی‌شوند.
