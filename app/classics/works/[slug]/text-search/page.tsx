import { IllustratedBanner } from "@/components/classics/IllustratedBanner";
import Link from "next/link";
import Form from "next/form";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Search, SearchX } from "lucide-react";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import { getWorkBySlug, toPersianDigits } from "@/lib/classics/catalog";
import { searchOriginal, sectionHref } from "@/lib/classics/text/store";
import { readingEdition } from "@/lib/classics/text/preview";
import { normalizeLiteraryText, pageNumber } from "@/lib/classics/text/normalize";
import { literaryMatch } from "@/lib/classics/text/highlight";
import "@/app/classics/work-shell.css";
import "./search.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "جست‌وجو در متن اصلی | قفسه کهن", robots: { index: false, follow: false } };
function Highlight({text, query}: {text: string | null; query: string}) {
  const result = literaryMatch(text ?? "", query);
  return <>{result.before}{result.match ? <mark>{result.match}</mark> : null}{result.after}</>;
}
export default async function OriginalSearch({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string; page?: string; preview?: string }> }) {
  const { slug } = await params;
  const query = await searchParams;
  const preview = typeof query.preview === "string" ? query.preview : undefined;
  const edition = await readingEdition(slug, preview);
  if (!edition) notFound();
  const work = getWorkBySlug(slug);
  const title = work?.title ?? edition.title;
  const q = typeof query.q === "string" ? query.q.slice(0,200).trim() : "";
  const page = pageNumber(query.page);
  const valid = normalizeLiteraryText(q).length >= 3;
  const results = valid ? await searchOriginal(edition,q,page) : [];
  const searchHref = (value: string, targetPage=1) => {
    const params = new URLSearchParams({q:value});
    if(targetPage>1)params.set("page",String(targetPage));
    if(preview)params.set("preview",preview);
    return `/classics/works/${slug}/text-search?${params}`;
  };
  const readHref = `/classics/works/${slug}/read${preview ? `?preview=${encodeURIComponent(preview)}` : ""}`;
  const content = <div className="original-search-page" dir="rtl">
    {slug==="shahnameh" ? <IllustratedBanner title="جست‌وجو در ابیات" art="/classics/artwork/sections/shahname-136.webp">
      واژه یا بخشی از یک مصراع را در شاهنامه پیدا کنید.<br/>
      <Link href={readHref}><BookOpen size={17} aria-hidden="true" />بازگشت به مطالعه<ArrowLeft size={15} aria-hidden="true" /></Link>
    </IllustratedBanner> : <header className="original-search-heading"><div><p>در میان واژه‌های {title}</p><h1>دنبال کدام بیت می‌گردی؟</h1><span>یک واژه یا بخشی از یک مصرع را بنویس؛ نتیجه را در متن اصلی بخوان.</span></div><Link href={readHref}><BookOpen size={17} aria-hidden="true" />بازگشت به مطالعه<ArrowLeft size={15} aria-hidden="true" /></Link></header>}
    {preview ? <p role="status" className="original-search-preview">پیش‌نمایش خصوصی نسخهٔ پیش‌نویس</p> : null}
    <section className="original-search-controls" aria-label="جست‌وجو در متن اصلی">
      <Form action={`/classics/works/${slug}/text-search`} key={q} className="original-search-form" role="search">
        {preview ? <input type="hidden" name="preview" value={preview} /> : null}
        <Search size={22} strokeWidth={1.6} aria-hidden="true" /><label htmlFor="original-query" className="sr-only">جست‌وجو در متن {title}</label><input id="original-query" name="q" defaultValue={q} maxLength={200} placeholder="مثلاً: توانا بود هر که دانا بود…" aria-describedby="original-search-help" autoComplete="off" /><button type="submit">جست‌وجو<ArrowLeft size={16} aria-hidden="true" /></button>
      </Form>
      <div className="original-search-hints"><p id="original-search-help">حداقل سه حرف؛ فاصله، نیم‌فاصله و اعراب مانع جست‌وجو نمی‌شوند.</p>{q ? <Link href={`/classics/works/${slug}/text-search${preview ? `?preview=${encodeURIComponent(preview)}` : ""}`}>پاک کردن جست‌وجو</Link> : <div><span>امتحان کن:</span>{(slug === "shahnameh" ? ["خرد","ایران","رستم"] : ["خرد","جهان","زندگی"]).map(word=><Link key={word} href={searchHref(word)}>{word}</Link>)}</div>}</div>
    </section>
    {valid && results.length ? <section aria-labelledby="original-results-title" className="original-search-results">
      <div className="original-results-heading"><h2 id="original-results-title">نتیجه‌ها برای «{q}»</h2><span>صفحهٔ {toPersianDigits(page)}</span></div>
      <ol>{results.slice(0,20).map((block,index)=>{
        const href=`${sectionHref(slug,block.full_path,preview)}${preview ? "&" : "?"}page=${block.result_page}#verse-${block.id}`;
        return <li key={block.id}><article><header><span className="original-result-index">{toPersianDigits((page-1)*20+index+1)}</span><a href={href} className="original-result-section">{block.title}</a>{block.verse_number ? <small>{block.block_kind === "couplet" ? "بیت" : "بند"} {toPersianDigits(block.verse_number)}</small> : null}</header><a href={href} className={`original-result-text${block.block_kind==="couplet"?" is-verse":block.block_kind==="hemistich"?" is-hemistich":""}`}>{block.block_kind==="couplet" ? <><span><Highlight text={block.hemistich_first} query={q} /></span><span><Highlight text={block.hemistich_second} query={q} /></span></> : <p><Highlight text={block.body} query={q} /></p>}</a><footer><a href={href}>خواندن در متن اصلی<ArrowLeft size={15} aria-hidden="true" /></a></footer></article></li>;
      })}</ol>
      <nav className="original-search-pagination" aria-label="صفحه‌های نتایج">{page>1 ? <Link href={searchHref(q,page-1)} rel="prev"><ArrowRight size={16} />صفحهٔ قبل</Link>:<span/>}<span>{toPersianDigits(page)}</span>{results.length>20 ? <Link href={searchHref(q,page+1)} rel="next">صفحهٔ بعد<ArrowLeft size={16} /></Link>:<span/>}</nav>
    </section> : <section className="original-search-empty" aria-live="polite">{q ? <SearchX size={34} strokeWidth={1.2} aria-hidden="true" /> : <Search size={34} strokeWidth={1.2} aria-hidden="true" />}<h2>{!q ? "یک واژه، آغاز یک کشف" : !valid ? "کمی بیشتر بنویس" : "این عبارت پیدا نشد"}</h2><p>{!q ? "از نام یک پهلوان تا مصرعی که به یاد داری؛ جست‌وجو را از همین‌جا شروع کن." : !valid ? "برای جست‌وجو دست‌کم سه حرف وارد کن." : "عبارت کوتاه‌تر یا واژهٔ دیگری را امتحان کن؛ جست‌وجو فقط متن اصلی را بررسی می‌کند."}</p>{page>1 ? <Link href={searchHref(q)}>بازگشت به نخستین صفحهٔ نتیجه‌ها</Link> : null}</section>}
  </div>;
  return slug==="shahnameh" && work ? <LiteraryWorkShell work={work} activeTab="search" preview={preview} hasAuthorizedOriginalText>{content}</LiteraryWorkShell> : <ClassicalShell directory>{content}</ClassicalShell>;
}
