import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditableHomeRegion } from "./HomeCustomization";
import { homeText, homeLinks, type HomeCustomization } from "@/lib/classics/home-customization";
import { LITERARY_REFERENCES } from "@/lib/classics/catalog";

export function ClassicalHomeFooter({ customization = {} }: { customization?: HomeCustomization }) {
  const t = (key: string) => homeText(customization, "footer", key);
  const menu = (key: string) => homeLinks(customization, "footer", key);
  return (
    <EditableHomeRegion as="footer" region="footer" className="home-footer" id="about-classics">
      <div className="home-footer-inner">
        <div className="home-footer-grid">
          <div className="home-footer-identity">
            <Link href="/classics" className="home-footer-brand">{t("title")}</Link>
            <p>{t("description")}</p>
            <nav aria-label="کتابخانهٔ ادبی">
              {menu("library").map(link => <Link key={link.href + link.label} href={link.href}>{link.label}</Link>)}
            </nav>
          </div>
          <div>
            <h2><Link href="/classics/categories">{t("categoriesTitle")}</Link></h2>
            <nav className="home-footer-categories" aria-label="تالارهای ادبی در پانوشت">
              {menu("categories").map(link => <Link key={link.href + link.label} href={link.href}>{link.label}</Link>)}
            </nav>
          </div>
          <div>
            <h2>{t("sourcesTitle")}</h2>
            <ul className="home-footer-sources">
              {LITERARY_REFERENCES.map(reference => (
                <li key={reference.id}>
                  <span>{t(`${reference.id}.title`)}</span>
                  <small>{t(`${reference.id}.author`)}</small>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="home-footer-bottom">
          <Link href={t("platformHref")} className="home-platform-link">{t("platformLabel")}<ArrowLeft size={17} aria-hidden="true" /></Link>
          <p>{t("copyright")}</p>
          <nav aria-label="اطلاعات و قوانین قفسه">
            {menu("legal").map(link => <Link key={link.href + link.label} href={link.href}>{link.label}</Link>)}
          </nav>
        </div>
      </div>
    </EditableHomeRegion>
  );
}
