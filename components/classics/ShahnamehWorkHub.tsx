import Link from "next/link";
import { ArrowLeft, BookOpen, ListTree, ScrollText, Search, Users } from "lucide-react";
import { LiteraryWorkShell } from "./LiteraryWorkShell";
import { OriginalContents } from "./OriginalContents";
import { ShahnamehEditorialHero } from "./shahnameh-hero/ShahnamehEditorialHero";
import { editionSections, sectionBlocks, sectionHref, type Edition } from "@/lib/classics/text/store";
import type { ClassicalWork } from "@/lib/classics/catalog";
import type { ShahnamehLiveSummary } from "@/lib/classics/ferdowsi/live-summary";
import "./shahnameh-hero/shahnameh-editorial.css";

export async function ShahnamehWorkHub({work, textEdition}: {
  work: ClassicalWork; textEdition: Edition | null; liveSummary: ShahnamehLiveSummary;
}) {
  const sections = textEdition ? await editionSections(textEdition) : [];
  const first = sections.find(section => section.has_text);
  const blocks = textEdition && first ? await sectionBlocks(textEdition, first, 1) : [];
  const firstSectionHref = first ? sectionHref("shahnameh", first.full_path) : "/classics/works/shahnameh/read";
  return <LiteraryWorkShell work={work} activeTab="overview" hasAuthorizedOriginalText={!!textEdition}>
    <div className="shahnameh-editorial-page">
      <ShahnamehEditorialHero firstSectionHref={firstSectionHref} sectionCount={sections.length} />
      <div className="shahnameh-reading-start" id="shahnameh-reading-start">
        <nav className="shahnameh-reading-ribbon" aria-label="دسترسی سریع">
          <a href="#shahnameh-contents">
            <ListTree size={20} aria-hidden="true" />
            فهرست شاهنامه
          </a>
          <Link href="/classics/works/shahnameh/stories">
            <ScrollText size={20} aria-hidden="true" />
            روایت‌ها
          </Link>
          <Link href="/classics/works/shahnameh/characters">
            <Users size={20} aria-hidden="true" />
            شخصیت‌ها
          </Link>
        </nav>
        <div className="shahnameh-reading-heading">
          <span className="shahnameh-reading-ornament" aria-hidden="true">✦</span>
          <h2>در شاهنامه بخوانید</h2>
          <p>از فهرست روایت‌ها انتخاب کنید یا از آغاز متن وارد جهان فردوسی شوید.</p>
        </div>
        <div className="shahnameh-original-layout">
          <aside className="shahnameh-contents-card" id="shahnameh-contents">
            <h3><BookOpen size={18} aria-hidden="true" />فهرست شاهنامه</h3>
            <p>بخش دلخواهتان را برای مطالعه انتخاب کنید.</p>
            {sections.length ? <OriginalContents sections={sections} slug="shahnameh" /> : <p>فهرست متن در حال آماده‌سازی است.</p>}
          </aside>
          <section className="shahnameh-opening" aria-labelledby="shahnameh-opening-title">
            <div className="shahnameh-opening-heading"><span>آغاز خواندن</span><Link href="/classics/works/shahnameh/text-search"><Search size={16} aria-hidden="true" />جست‌وجو در متن</Link></div>
            <h3 id="shahnameh-opening-title">{first?.title ?? "متن اصلی شاهنامه"}</h3>
            <div className="shahnameh-opening-verses">{blocks.slice(0,6).map(block => <div key={block.id} className={block.block_kind === "couplet" || block.block_kind === "hemistich" ? "classics-poetry" : undefined}>{block.block_kind === "couplet" ? <><span>{block.hemistich_first}</span><span>{block.hemistich_second}</span></> : <p>{block.body}</p>}</div>)}</div>
            {first ? <Link className="home-button home-primary" href={sectionHref("shahnameh", first.full_path)}>ادامهٔ خواندن<BookOpen size={17} aria-hidden="true" /><ArrowLeft size={16} aria-hidden="true" /></Link> : <p>متن اصلی هنوز منتشر نشده است.</p>}
          </section>
        </div>
      </div>
    </div>
  </LiteraryWorkShell>;
}
