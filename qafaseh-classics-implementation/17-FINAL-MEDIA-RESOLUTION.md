# تعیین تکلیف رسانه‌ها

۲۸ فایل قبلاً از منبع با checksum تأیید و اکنون checksum محلی دوباره بررسی شد. تلاش تازه برای شش فایل باقی‌مانده شکست خورد؛ نتیجه دسترسی در جدول زیر است. Timeout وجود یا حذف فایل را ثابت نمی‌کند و از آن نمی‌توان نامعتبر بودن credential را نتیجه گرفت. سه مسیر در اجرای قدیمی NoSuchKey نیز داشته‌اند.

| Key مبدأ | Entity | خطای فعلی | فایل هم‌نام محلی | مقصد |
|---|---|---|---|---|
| uploads/1777545708860-f7621b5d-bc29-4d69-9a64-ae80a87b8ed8.png | [{"table":"characters","id":"07b544e6-8182-4360-a67c-58e01cb804a8"},{"table":"media","id":"character:07b544e6-8182-4360-a67c-58e01cb804a8:scene"}] | TimeoutError | 0 | /classics/ferdowsi/uploads/1777545708860-f7621b5d-bc29-4d69-9a64-ae80a87b8ed8.png |
| uploads/1777421453509-c2cafe79-c659-4ee3-bdc2-426fe1aa5f3f.png | [{"table":"characters","id":"62404ac4-dfd4-44d2-8f27-fbcf52da8751"},{"table":"media","id":"character:62404ac4-dfd4-44d2-8f27-fbcf52da8751:scene"}] | TimeoutError | 0 | /classics/ferdowsi/uploads/1777421453509-c2cafe79-c659-4ee3-bdc2-426fe1aa5f3f.png |
| uploads/1777421735163-30c43a02-83cf-46d4-82b5-a96d880e0b00.png | [{"table":"characters","id":"d5ec2117-fc4e-48dd-81f5-1d1887edaa44"},{"table":"media","id":"character:d5ec2117-fc4e-48dd-81f5-1d1887edaa44:scene"}] | TimeoutError | 0 | /classics/ferdowsi/uploads/1777421735163-30c43a02-83cf-46d4-82b5-a96d880e0b00.png |
| uploads/2026/05/d5113271-ceec-4de5-9457-5979d3e32790.png | [{"table":"characters","id":"9c1970d5-f31b-44fe-8cc1-760acc9cf322"}] | TimeoutError | 0 | /classics/ferdowsi/uploads/2026/05/d5113271-ceec-4de5-9457-5979d3e32790.png |
| uploads/2026/05/2e24dcc0-37df-438e-8d68-52b21a955485.webp | [{"table":"characters","id":"9c1970d5-f31b-44fe-8cc1-760acc9cf322"}] | TimeoutError | 0 | /classics/ferdowsi/uploads/2026/05/2e24dcc0-37df-438e-8d68-52b21a955485.webp |
| uploads/2026/09/ecbcd7c2-e986-4439-b08b-05e7f744e594.webp | [{"table":"characters","id":"4ddb72f3-32d4-45af-a788-cff61c114485"}] | TimeoutError | 0 | /classics/ferdowsi/uploads/2026/09/ecbcd7c2-e986-4439-b08b-05e7f744e594.webp |

جستجوی read-only در public مبدأ و مقصد انجام شد. فایل‌های اصلی حذف یا جایگزین نشدند. اقدام لازم: فراهم‌کردن نسخه اصلی این شش key یا دسترسی شبکه پایدار به bucket مبدأ برای تکرار GetObject. مجوز write یا انتشار لازم نیست. وضعیت BLOCKED؛ تصویر جایگزین اصل محسوب نمی‌شود.


تصمیم جدید مالک محصول: شش رسانه ناموجود Known Issue غیرمسدودکننده‌اند. بازیابی بیشتر متوقف شد؛ DB referenceها حفظ‌اند. Fallback SVG لاجوردی/طلایی با عنوان صریح تصویر در دسترس نیست، در تصاویر و lightbox اعمال شد. تست helper و HTTP fallback پاس‌اند. Regression جدید 459 PASS / 0 FAIL / 0 SKIP؛ HTTP جدید 77 PASS / 0 FAIL.


هنگام بازیابی احتمالی فایل‌ها در آینده، فهرست known missing در lib/classics/ferdowsi/image-fallback.ts نیز باید به‌روزرسانی شود. اکنون هیچ تلاش بازیابی بیشتری انجام نمی‌شود.
