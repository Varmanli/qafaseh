import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { Breadcrumbs } from "@/components/classics/Breadcrumbs";
import { getAllCategories } from "@/lib/classics/catalog";

import "./worlds.css";

export const metadata: Metadata = {
  title: "جهان‌های ادبی | قفسه کهن",
  description: "هشت دریچه به ادبیات فارسی؛ جهان حماسه، عرفان، حکمت، عشق، شعر، تاریخ، قصه و اندیشه را در قفسه کهن کشف کنید.",
  alternates: { canonical: "/classics/categories" },
};
export const dynamic = "force-dynamic";

export default function LiteraryWorldsPage() {
  const categories = getAllCategories();
  return <ClassicalShell directory>
    <div className="worlds-page">
      <Breadcrumbs items={[{label:"قفسه",href:"/"},{label:"قفسه کهن",href:"/classics"},{label:"جهان‌های ادبی"}]} />
      <section className="home-hero worlds-intro" aria-labelledby="worlds-title">
        <div className="home-hero-copy">
          <p className="home-eyebrow">قفسه کهن</p>
          <h1 id="worlds-title">جهان‌های ادبی</h1>
          <p className="home-hero-description">از حماسه و عرفان تا قصه و غزل؛ دنیای خودت را در ادبیات فارسی پیدا کن.</p>
          <div className="home-hero-actions"><a href="#explore-worlds" className="home-button home-primary">جهان خودت را پیدا کن<ArrowLeft size={18} aria-hidden="true" /></a></div>
        </div>
        <div className="home-hero-art worlds-intro-art">
          <span className="home-geometry" aria-hidden="true" />
          <Image src="/classics/artwork/worlds/hero.webp" alt="کتاب گشوده و قلم سنگی با هشت طاق، نماد جهان‌های ادبی" fill sizes="(max-width: 700px) 85vw, 40vw" preload />
        </div>
      </section>
      <section id="explore-worlds" className="worlds-catalog" aria-labelledby="worlds-grid-title">
        <div className="worlds-section-heading"><h2 id="worlds-grid-title">کدام جهان تو را می‌خواند؟</h2><span>مسیرت را انتخاب کن</span></div>
        <div className="worlds-grid">
          {categories.map(category => <Link key={category.slug} href={`/classics/categories/${category.slug}`} className="worlds-card">
            <div className="worlds-card-art"><span aria-hidden="true" /><Image src={`/classics/artwork/worlds/${category.slug}.webp`} alt={`پیکرهٔ سنگی نماد ${category.title}`} fill sizes="(max-width: 600px) 42vw, (max-width: 1000px) 24vw, 17vw" /></div>
            <div className="worlds-card-copy"><h3>{category.title}</h3><p>{category.subtitle}</p><span className="worlds-card-link">کشف این جهان<ArrowLeft size={16} aria-hidden="true" /></span></div>
          </Link>)}
        </div>
      </section>
      <section className="worlds-invitation">
        <span className="worlds-invitation-icon"><BookOpen size={30} strokeWidth={1.2} aria-hidden="true" /></span>
        <div><h2>مرز جهان‌ها، پایان داستان نیست.</h2><p>بسیاری از آثار، میان چند جهان زندگی می‌کنند. برای کشف مسیرهای تازه، همهٔ آثار را یک‌جا ببین.</p></div>
        <Link href="/classics/works">گشت‌وگذار در آثار<ArrowLeft size={17} aria-hidden="true" /></Link>
      </section>
    </div>
  </ClassicalShell>;
}
