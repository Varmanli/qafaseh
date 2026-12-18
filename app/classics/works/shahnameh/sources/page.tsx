import { IllustratedBanner } from "@/components/classics/IllustratedBanner";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import {
  getAuthorById,
  getReferencesByIds,
  getWorkBySlug,
  toPersianDigits,
} from "@/lib/classics/catalog";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { publicEdition } from "@/lib/classics/text/store";

export const metadata: Metadata = {
  title: "نسخه‌ها و منابع شاهنامه | شاهنامه‌سرا",
  description:
    "اطلاعات نسخه‌شناسی، تصحیح‌های انتقادی مرجع، مراجع پژوهشی و تفکیک لایه‌های محتوایی شاهنامه در قفسه کهن.",
  alternates: { canonical: "/classics/works/shahnameh/sources" },
};

export const dynamic = "force-dynamic";

export default async function ShahnamehSourcesPage() {
  const work = getWorkBySlug("shahnameh");
  if (!work) notFound();

  const [textEdition] = await Promise.all([publicEdition("shahnameh")]);
  const author = getAuthorById(work.authorId);
  const references = getReferencesByIds(work.referenceIds);

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="sources"
      hasAuthorizedOriginalText={Boolean(textEdition)}
      breadcrumbsTail={[{ label: "نسخه‌ها و منابع" }]}
    >
      <div className="work-hub-page">
        <IllustratedBanner art="/classics/artwork/sections/shahname-857.webp" title="نسخه‌ها و منابع شاهنامه">
            معرفی تصحیح‌های مرجع، منابع پژوهشی و تفکیک شفاف میان متن اصلی،
            نسخه‌های ویراسته و محتوای تحریریه‌ای قفسه کهن.
        </IllustratedBanner>

        <section
          className="work-hub-section"
          style={{ marginTop: 12 }}
          aria-labelledby="content-layers-heading"
        >
          <div className="home-section-heading">
            <h2 id="content-layers-heading">تفکیک لایه‌های محتوایی</h2>
            {author ? (
              <Link href={`/classics/authors/${author.slug}`}>
                <span>صفحهٔ {author.name}</span>
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            ) : null}
          </div>

          <ul className="editorial-structured-list">
            <li className="editorial-structured-row">
              <div>
                <h3>متن اصلی شاهنامه</h3>
                <p>
                  {textEdition
                    ? `${textEdition.title} — ${toPersianDigits(textEdition.section_count)} بخش، ${toPersianDigits(textEdition.couplet_count)} بیت کامل و ${toPersianDigits(textEdition.hemistich_count)} مصراع.`
                    : "متن اصلی شاهنامه به‌صورت مجزا در زیرساخت متنی قفسه کهن نگهداری می‌شود و تا پیش از تکمیل بررسی نسخه و حقوق انتشار، به‌صورت عمومی منتشر نمی‌شود."}
                </p>
              </div>
            </li>
            <li className="editorial-structured-row">
              <div>
                <h3>داستان‌ها و خلاصهٔ روایت‌ها</h3>
                <p>
                  روایت‌های منثور و بخش‌بندی‌شده برای آشنایی خواننده با سیر
                  داستان‌های شاهنامه و دسترسی سریع به شخصیت‌های هر روایت.
                </p>
              </div>
            </li>
            <li className="editorial-structured-row">
              <div>
                <h3>پروندهٔ شخصیت‌ها و شجره‌نامه‌ها</h3>
                <p>
                  اطلاعات شخصیت‌ها، دودمان‌ها و پیوندهای خاندانی که بر پایهٔ
                  منابع معتبر شاهنامه‌پژوهی گردآوری شده‌اند.
                </p>
              </div>
            </li>
          </ul>
        </section>

        {work.editions && work.editions.length > 0 ? (
          <section
            className="work-hub-section"
            aria-labelledby="editions-heading"
          >
            <div className="home-section-heading">
              <h2 id="editions-heading">تصحیح‌های انتقادی مرجع</h2>
              <Link href={SHAHNAMEH_ROUTES.hub}>
                <span>بازگشت به شاهنامه‌سرا</span>
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>

            <ul className="editorial-structured-list">
              {work.editions.map((edition) => (
                <li key={edition.id} className="editorial-structured-row">
                  <div>
                    <h3>
                      {edition.title}
                      {edition.isDefault ? " (نسخهٔ مبنا)" : ""}
                    </h3>
                    <p>
                      {[edition.editor, edition.publisher]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {edition.manuscriptBasis ? (
                      <p>{edition.manuscriptBasis}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {references.length > 0 ? (
          <section
            className="work-hub-section"
            aria-labelledby="references-heading"
          >
            <div className="home-section-heading">
              <h2 id="references-heading">مراجع کتاب‌شناختی</h2>
            </div>

            <ul className="editorial-structured-list">
              {references.map((ref) => (
                <li key={ref.id} className="editorial-structured-row">
                  <div>
                    <h3>{ref.title}</h3>
                    <p>
                      {[ref.authorOrEditor, ref.publisher]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {ref.note ? <p>{ref.note}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </LiteraryWorkShell>
  );
}
