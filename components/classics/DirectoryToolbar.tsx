"use client";

import { useEffect, useRef, useState } from "react";
import Form from "next/form";
import Link from "next/link";
import { ArrowDownUp, Check, Search, SlidersHorizontal, X } from "lucide-react";
import { getAllCategories, TEXT_FORM_LABELS, PUBLICATION_STATUS_META } from "@/lib/classics/catalog";
import type { directoryFilters } from "@/lib/classics/catalog/directory";

export function DirectoryToolbar({ filters, kind }: { filters: ReturnType<typeof directoryFilters>; kind: "authors" | "works" }) {
  const isWorks = kind === "works";
  const path = `/classics/${kind}`;
  const searchLabel = isWorks ? "جست‌وجوی اثر یا نویسنده" : "جست‌وجوی شاعر یا نویسنده";
  const hasFilters = filters.category !== "all" || (isWorks && (filters.form !== "all" || filters.status !== "all"));
  const [panel, setPanel] = useState<"filter" | "sort" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const filterButton = useRef<HTMLButtonElement>(null);
  const sortButton = useRef<HTMLButtonElement>(null);
  const categories = [{ slug: "all", title: "همهٔ جهان‌ها" }, ...getAllCategories()];
  const sorts = [{ value: "catalog", label: "پیشنهادی" }, { value: "name-asc", label: "الف تا ی" }, { value: "name-desc", label: "ی تا الف" }];
  useEffect(() => {
    if (!panel) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setPanel(null); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setPanel(null); (panel === "filter" ? filterButton : sortButton).current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [panel]);
  return <div ref={root} className="authors-toolbar">
    <Form action={path} scroll={false} role="search" aria-label={searchLabel}>
      <div className="authors-search-row">
        <div className="authors-search-input">
          <input type="search" name="q" defaultValue={filters.q} maxLength={200} aria-label={searchLabel} placeholder={`${searchLabel}...`} />
          <button type="submit" aria-label="جست‌وجو"><Search size={19} aria-hidden="true" /></button>
        </div>
        <button ref={filterButton} type="button" className="authors-tool-button" aria-label="فیلتر" aria-expanded={panel === "filter"} aria-controls="authors-filter-panel" data-active={hasFilters} onClick={() => setPanel(panel === "filter" ? null : "filter")}><SlidersHorizontal size={18} aria-hidden="true" /><span>فیلتر</span>{hasFilters ? <i /> : null}</button>
        <button ref={sortButton} type="button" className="authors-tool-button" aria-label="مرتب‌سازی" aria-expanded={panel === "sort"} aria-controls="authors-sort-panel" data-active={filters.sort !== "catalog"} onClick={() => setPanel(panel === "sort" ? null : "sort")}><ArrowDownUp size={18} aria-hidden="true" /><span>مرتب‌سازی</span></button>
      </div>
      <div id="authors-filter-panel" className="authors-tool-panel" hidden={panel !== "filter"}>
        <fieldset><legend>جهان ادبی</legend>{categories.map(category => <label key={category.slug}>
          <input type="radio" name="category" value={category.slug} defaultChecked={filters.category === category.slug} onChange={event => { event.currentTarget.form?.requestSubmit(); setPanel(null); }} />
          <span>{category.title}</span><Check size={15} aria-hidden="true" />
        </label>)}</fieldset>
        {isWorks ? <>
          <fieldset><legend>قالب ادبی</legend>{[{ value: "all", label: "همهٔ قالب‌ها" }, ...Object.entries(TEXT_FORM_LABELS).map(([value, label]) => ({ value, label }))].map(option => <label key={option.value}>
            <input type="radio" name="form" value={option.value} defaultChecked={filters.form === option.value} onChange={event => { event.currentTarget.form?.requestSubmit(); setPanel(null); }} /><span>{option.label}</span><Check size={15} aria-hidden="true" />
          </label>)}</fieldset>
          <fieldset><legend>وضعیت اثر</legend>{[{ value: "all", label: "همهٔ وضعیت‌ها" }, ...Object.entries(PUBLICATION_STATUS_META).map(([value, meta]) => ({ value, label: meta.shortLabel }))].map(option => <label key={option.value}>
            <input type="radio" name="status" value={option.value} defaultChecked={filters.status === option.value} onChange={event => { event.currentTarget.form?.requestSubmit(); setPanel(null); }} /><span>{option.label}</span><Check size={15} aria-hidden="true" />
          </label>)}</fieldset>
        </> : null}
      </div>
      <div id="authors-sort-panel" className="authors-tool-panel authors-sort-panel" hidden={panel !== "sort"}>
        <fieldset><legend>مرتب‌سازی بر اساس</legend>{sorts.map(sort => <label key={sort.value}>
          <input type="radio" name="sort" value={sort.value} defaultChecked={filters.sort === sort.value} onChange={event => { event.currentTarget.form?.requestSubmit(); setPanel(null); }} />
          <span>{sort.label}</span><Check size={15} aria-hidden="true" />
        </label>)}</fieldset>
      </div>
    </Form>
    {hasFilters || filters.sort !== "catalog" || filters.q ? <div className="authors-active-filters">
      {filters.category !== "all" ? <span>{categories.find(category => category.slug === filters.category)?.title}</span> : null}
      {filters.sort !== "catalog" ? <span>{sorts.find(sort => sort.value === filters.sort)?.label}</span> : null}
      {isWorks && filters.form !== "all" ? <span>{TEXT_FORM_LABELS[filters.form]}</span> : null}
      {isWorks && filters.status !== "all" ? <span>{PUBLICATION_STATUS_META[filters.status].shortLabel}</span> : null}
      <Link href={path} scroll={false}><X size={13} aria-hidden="true" />پاک کردن فیلترها</Link>
    </div> : null}
  </div>;
}
