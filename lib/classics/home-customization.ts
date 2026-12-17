import { z } from "zod";
import { getAllCategories, getAuthorBySlug, getCatalogWorkBySlug, getAuthorById, LITERARY_REFERENCES } from "@/lib/classics/catalog";
import { HOMEPAGE_ARTWORK } from "@/lib/classics/artwork/homepage";

export type HomeLink = { label: string; href: string };
export type HomeSlide = { title: string; description: string; image: string; alt: string; eyebrow: string; actions: HomeLink[] };
export type HomeValue = string | HomeLink[] | HomeSlide[];
export type HomeField = { key: string; label: string; type: "text" | "image" | "url" | "links" | "slides" | "toggle" | "number"; value: HomeValue };
export type HomeRegion = { title: string; fields: HomeField[]; removable?: boolean };
export type SavedHomeRegion = { values: Record<string, HomeValue>; hidden: boolean; revision: string | null };
export type HomeCustomization = Record<string, SavedHomeRegion>;
const text = (key: string, label: string, value: string): HomeField => ({ key, label, value, type: "text" });
const image = (key: string, label: string, value: string): HomeField => ({ key, label, value, type: "image" });
const url = (key: string, label: string, value: string): HomeField => ({ key, label, value, type: "url" });
const links = (key: string, label: string, value: HomeLink[]): HomeField => ({ key, label, value, type: "links" });
export const homeAuthorSlugs = ["ferdowsi", "saadi", "molana", "hafez", "attar", "nezami", "khayyam", "asadi-tusi"];
export const homeWorkSlugs = ["shahnameh", "golestan", "bustan", "mantiq-al-tayr", "masnavi-manavi", "divan-hafez", "khamseh-nezami", "garshaspnameh"];
export const homeHeritageSlugs = ["garshaspnameh", "borzunameh", "banu-goshasbnameh", "faramarznameh", "kushnameh", "samak-e-ayyar"];
export const HOME_REGIONS: Record<string, HomeRegion> = {
  header: { title: "هدر و منوی اصلی", fields: [text("title", "نام بخش", "قفسه کهن"), text("subtitle", "زیرعنوان", "گنجینهٔ ادبیات کهن ایران"), image("logo", "لوگوی اختصاصی (خالی: لوگوی اصلی قفسه)", ""), links("bottomMenu", "منوی پایین موبایل", [{label:"خانه",href:"/classics"},{label:"آثار",href:"/classics/works"},{label:"شاعران",href:"/classics/authors"},{label:"جهان‌های ادبی",href:"/classics/categories"},{label:"بازگشت به قفسه",href:"/"}]), links("menu", "منوی اصلی", [{label:"خانه",href:"/classics"},{label:"شاعران و نویسندگان",href:"/classics/authors"},{label:"آثار",href:"/classics/works"},{label:"جهان‌های ادبی",href:"/classics/categories"},{label:"درباره قفسه",href:"/classics#about-classics"}])] },
  hero: { title: "معرفی ابتدای صفحه", removable: true, fields: [text("eyebrow","روتیتر","قفسه کهن"),text("title","عنوان","ادبیات ماندگار ایران"),text("description","توضیحات","سفری در جهان شعر، حکمت، حماسه و عرفان؛ با آثار بزرگ‌ترین شاعران و نویسندگان فارسی."),image("image","تصویر",HOMEPAGE_ARTWORK.hero.src),text("alt","توضیح تصویر",HOMEPAGE_ARTWORK.hero.alt),links("actions","دکمه‌ها",[{label:"کاوش در آثار",href:"/classics/works"},{label:"درباره قفسه",href:"/classics#about-classics"}])] },
  categories: { title: "جهان‌های ادبی", removable: true, fields: [links("items","جهان‌های ادبی",getAllCategories().map(c=>({label:c.title,href:`/classics/categories/${c.slug}`})))] },
  featured: { title: "اثر شاخص", removable: true, fields: [text("tag","برچسب","اثر شاخص"),text("title","عنوان","شاهنامه فردوسی"),text("description","توضیحات","حماسه‌ای جاودان از اسطوره، پهلوانی و هویت ایرانی؛ روایت شکوه، رنج و پایداری یک ملت."),text("button","متن دکمه","ورود به شاهنامه‌سرا"),url("href","لینک دکمه","/classics/works/shahnameh"),image("image","تصویر",HOMEPAGE_ARTWORK.architecture.src),text("alt","توضیح تصویر",HOMEPAGE_ARTWORK.architecture.alt)] },
  authors: { title: "بزرگان ادب پارسی", removable: true, fields: [text("title","عنوان","بزرگان ادب پارسی"),text("button","متن لینک","مشاهده همه نویسندگان"),url("href","لینک","/classics/authors"),text("caption","زیرنویس","چهره‌ها برداشت هنری از شاعران‌اند و بازنمایی تاریخی نیستند."),...homeAuthorSlugs.flatMap(slug=>{const a=getAuthorBySlug(slug)!;return [text(`${slug}.name`,"نام — "+a.name,a.name),text(`${slug}.role`,"معرفی — "+a.name,a.role),image(`${slug}.image`,"تصویر — "+a.name,HOMEPAGE_ARTWORK[slug].src),url(`${slug}.href`,"لینک — "+a.name,`/classics/authors/${slug}`)]})] },
  works: { title: "آثار منتخب", removable: true, fields: [text("title","عنوان","آثار منتخب"),text("button","متن لینک","مشاهده همه آثار"),url("href","لینک","/classics/works"),...homeWorkSlugs.flatMap(slug=>{const w=getCatalogWorkBySlug(slug)!;return [text(`${slug}.title`,"نام اثر — "+w.title,w.title),text(`${slug}.author`,"نویسنده — "+w.title,getAuthorById(w.authorId)?.name||w.authorLabel||""),image(`${slug}.image`,"تصویر جلد — "+w.title,""),url(`${slug}.href`,"لینک — "+w.title,`/classics/works/${slug}`)]})] },
  heritage: { title: "گنجینه‌های کمتر شناخته‌شده", removable: true, fields: [text("eyebrow","روتیتر","میراثی برای دوباره خواندن"),text("title","عنوان","گنجینه‌های کمتر شناخته‌شده"),text("description","توضیحات","فراتر از آثار نام‌آشنا، میراثی را کشف کنید که کمتر خوانده شده، اما همچنان ارزشمند است."),text("button","متن دکمه","کشف روایت‌های کهن"),url("href","لینک دکمه","/classics/categories/epic-mythology"),image("image","تصویر",HOMEPAGE_ARTWORK["asadi-tusi"].src),text("caption","زیرنویس تصویر","اسدی توسی · سرایندهٔ گرشاسب‌نامه"),links("items","فهرست آثار",homeHeritageSlugs.map(slug=>({label:getCatalogWorkBySlug(slug)!.title,href:`/classics/works/${slug}`})))] },
  search: { title: "جست‌وجو", removable: true, fields: [text("eyebrow","روتیتر","جست‌وجو در قفسه کهن"),text("title","عنوان","در جست‌وجوی یک بیت، یک داستان، یک اندیشه؟"),text("description","توضیحات","از نام یک شاعر تا جهان یک داستان؛ مسیر کشف شما از اینجا آغاز می‌شود."),text("placeholder","متن ورودی","در آثار، شاعران و موضوعات جست‌وجو کنید...")] },
  footer: { title: "فوتر", removable: true, fields: [text("title","نام بخش","قفسه کهن"),text("description","توضیحات","خانهٔ ادبیات کلاسیک ایران؛ برای شناخت شاهکارهای ماندگار و کشف صداهای کمتر شنیده‌شدهٔ میراث ادبی پارسی."),text("categoriesTitle","عنوان جهان‌ها","جهان‌های ادبی"),text("sourcesTitle","عنوان منابع","منابع و مراجع"),text("platformLabel","متن بازگشت","بازگشت به قفسه"),url("platformHref","لینک بازگشت","/"),text("copyright","متن پایانی","پاسداشت زبان فارسی و میراث مکتوب ایران"),links("library","لینک‌های کتابخانه",[{label:"شاعران و نویسندگان",href:"/classics/authors"},{label:"همهٔ آثار",href:"/classics/works"},{label:"شاهنامه‌سرا",href:"/classics/works/shahnameh"}]),links("categories","جهان‌های ادبی",getAllCategories().map(c=>({label:c.title,href:`/classics/categories/${c.slug}`}))),links("legal","لینک‌های پایین",[{label:"درباره قفسه",href:"/about"},{label:"تماس با ما",href:"/contact"},{label:"حریم خصوصی",href:"/privacy"},{label:"شرایط استفاده",href:"/terms"}]),...LITERARY_REFERENCES.flatMap(r=>[text(`${r.id}.title`,"منبع — "+r.title,r.title),text(`${r.id}.author`,"پدیدآور — "+r.title,r.authorOrEditor || "")])] },
};

// Keep the original fields readable so existing saved homepage content becomes slide one.
for (const region of ["hero", "featured"]) {
  HOME_REGIONS[region].fields.push(
    { key: "slides", label: "اسلایدها", type: "slides", value: [legacyHomeSlide({}, region)] },
    { key: "autoplay", label: "پخش خودکار", type: "toggle", value: "off" },
    { key: "interval", label: "فاصلهٔ تعویض اسلاید (ثانیه)", type: "number", value: "6" },
  );
}

function legacyHomeSlide(config: HomeCustomization, region: string): HomeSlide {
  const value = (key: string) => (config[region]?.values[key] ?? HOME_REGIONS[region].fields.find(f => f.key === key)?.value ?? "") as string;
  return { title: value("title"), description: value("description"), image: value("image"), alt: value("alt"), eyebrow: region === "hero" ? value("eyebrow") : "", actions: region === "hero" ? (config[region]?.values.actions ?? HOME_REGIONS.hero.fields.find(f => f.key === "actions")!.value) as HomeLink[] : [{label: value("button"), href: value("href")}] };
}
export function homeSlides(config: HomeCustomization, region: string): HomeSlide[] {
  return config[region]?.values.slides as HomeSlide[] ?? [legacyHomeSlide(config, region)];
}

export function isSafeHomeUrl(value: string): boolean {
  if (!value || /[\\\x00-\x20]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  if (value.startsWith("#")) return true;
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
const safeUrl = z.string().max(2048).refine(isSafeHomeUrl,"لینک باید مسیر داخلی یا نشانی HTTPS معتبر باشد");
const linkSchema = z.object({label:z.string().trim().min(1).max(150),href:safeUrl}).strict();
const slideSchema = z.object({title:z.string().trim().min(1).max(300),description:z.string().max(5000),image:z.union([z.literal(""),safeUrl]),alt:z.string().max(500),eyebrow:z.string().max(150),actions:z.array(linkSchema).max(2)}).strict();
export const homeRegionInputSchema = z.object({
  region: z.string().refine(key=>Object.hasOwn(HOME_REGIONS,key),"بخش نامعتبر است"),
  revision: z.string().uuid().nullable(),
  hidden: z.boolean(),
  values: z.record(z.string(),z.union([z.string().max(5000),z.array(linkSchema).max(30),z.array(slideSchema).min(1).max(12)])),
}).strict().superRefine((input,ctx)=>{
  const definition=HOME_REGIONS[input.region]; if(!definition) return;
  if(input.hidden&&!definition.removable) ctx.addIssue({code:"custom",message:"هدر قابل حذف نیست"});
  for(const [key,value] of Object.entries(input.values)) {
    const field=definition.fields.find(f=>f.key===key);
    if(!field || (["links","slides"].includes(field.type))!==Array.isArray(value)) {ctx.addIssue({code:"custom",message:"فیلد نامعتبر است"});continue;}
    if(field.type === "slides" && !z.array(slideSchema).min(1).max(12).safeParse(value).success) ctx.addIssue({code:"custom",message:"اسلایدها باید بین ۱ تا ۱۲ مورد با عنوان و لینک معتبر باشند"});
    if(field.type === "links" && !z.array(linkSchema).max(30).safeParse(value).success) ctx.addIssue({code:"custom",message:"لینک نامعتبر است"});
    if(field.type === "toggle" && !["on","off"].includes(String(value))) ctx.addIssue({code:"custom",message:"تنظیم پخش خودکار معتبر نیست"});
    if(field.type === "number" && !/^(?:[3-9]|[12][0-9]|30)$/.test(String(value))) ctx.addIssue({code:"custom",message:"زمان تعویض باید بین ۳ تا ۳۰ ثانیه باشد"});
    if(key === "bottomMenu" && Array.isArray(value) && value.length > 6) ctx.addIssue({code:"custom",message:"منوی پایین حداکثر ۶ لینک دارد"});
    if(typeof value==="string" && (field.type==="image"||field.type==="url") && !(field.type==="image"&&value==="") && !isSafeHomeUrl(value)) ctx.addIssue({code:"custom",message:"نشانی تصویر یا لینک معتبر نیست"});
  }
});
export function homeFields(config: HomeCustomization, region: string): HomeField[] {
  return HOME_REGIONS[region].fields.map(field=>({...field,value:field.type === "slides" ? homeSlides(config,region) : config[region]?.values[field.key]??field.value}));
}
export function homeText(config: HomeCustomization, region: string, key: string): string {
  return homeFields(config,region).find(f=>f.key===key)?.value as string ?? "";
}
export function homeLinks(config: HomeCustomization, region: string, key: string): HomeLink[] {
  const links = homeFields(config,region).find(f=>f.key===key)?.value as HomeLink[] ?? [];
  return region === "header" ? links.map(link => ["/classics#literary-worlds", "#literary-worlds"].includes(link.href) ? {...link, href:"/classics/categories"} : link) : links;
}
