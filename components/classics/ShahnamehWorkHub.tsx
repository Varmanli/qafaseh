import Link from "next/link";
import { ArrowLeft, BookOpen, Search } from "lucide-react";
import { LiteraryWorkShell } from "./LiteraryWorkShell";
import { OriginalContents } from "./OriginalContents";
import { ShahnamehCinematicHero } from "./shahnameh-hero/ShahnamehCinematicHero";
import { editionSections, sectionBlocks, sectionHref, type Edition } from "@/lib/classics/text/store";
import type { ClassicalWork } from "@/lib/classics/catalog";
import type { ShahnamehLiveSummary } from "@/lib/classics/ferdowsi/live-summary";

export async function ShahnamehWorkHub({work, textEdition}: {
  work: ClassicalWork; textEdition: Edition | null; liveSummary: ShahnamehLiveSummary;
}) {
  const sections = textEdition ? await editionSections(textEdition) : [];
  const first = sections.find(section => section.has_text);
  const blocks = textEdition && first ? await sectionBlocks(textEdition, first, 1) : [];
  const firstSectionHref = first ? sectionHref("shahnameh", first.full_path) : "/classics/works/shahnameh/read";
  return <LiteraryWorkShell work={work} activeTab="overview" hasAuthorizedOriginalText={!!textEdition}>
    <div className="work-hub-page shahnameh-reading-home">
      <ShahnamehCinematicHero firstSectionHref={firstSectionHref} sectionCount={sections.length} />
      <div id="shahnameh-reading-start" className="shahnameh-original-layout">
        <aside className="shahnameh-contents-card"><h2><BookOpen size={18} aria-hidden="true" />فهرست شاهنامه</h2><p>بخش دلخواهت را برای مطالعه انتخاب کن.</p>{sections.length ? <OriginalContents sections={sections} slug="shahnameh" /> : <p>فهرست متن در حال آماده‌سازی است.</p>}</aside>
        <section className="shahnameh-opening" aria-labelledby="shahnameh-opening-title">
          <div className="shahnameh-opening-heading"><span>آغاز خواندن</span><Link href="/classics/works/shahnameh/text-search"><Search size={16} aria-hidden="true" />جست‌وجو در متن</Link></div>
          <h2 id="shahnameh-opening-title">{first?.title ?? "متن اصلی شاهنامه"}</h2>
          <div className="shahnameh-opening-verses">{blocks.slice(0,6).map(block => <div key={block.id} className={block.block_kind === "couplet" || block.block_kind === "hemistich" ? "classics-poetry" : undefined}>{block.block_kind === "couplet" ? <><span>{block.hemistich_first}</span><span>{block.hemistich_second}</span></> : <p>{block.body}</p>}</div>)}</div>
          {first ? <Link className="home-button home-primary" href={sectionHref("shahnameh", first.full_path)}>ادامهٔ خواندن<BookOpen size={17} aria-hidden="true" /><ArrowLeft size={16} aria-hidden="true" /></Link> : <p>متن اصلی هنوز منتشر نشده است.</p>}
        </section>
      </div>
    </div>
  </LiteraryWorkShell>;
}
