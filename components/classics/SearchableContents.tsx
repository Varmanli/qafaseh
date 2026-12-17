"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { normalizeLiteraryText } from "@/lib/classics/text/normalize";

export type ContentsItem = { id: string; parentId: string | null; path: string; title: string; href: string; hasText: boolean };

export function SearchableContents({ items, current }: { items: ContentsItem[]; current?: string }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(() => new Set(items.filter(item => current && (current === item.path || current.startsWith(item.path + "/"))).map(item => item.id)));
  const { groups, parents } = useMemo(() => {
    const groups = new Map<string | null, ContentsItem[]>();
    const parents = new Map(items.map(item => [item.id, item]));
    items.forEach(item => { const list = groups.get(item.parentId) ?? []; list.push(item); groups.set(item.parentId,list); });
    return { groups, parents };
  }, [items]);
  const key = normalizeLiteraryText(query.trim());
  const results = key ? items.filter(item => normalizeLiteraryText(item.title).includes(key)) : [];
  function tree(parent: string | null): React.ReactNode {
    return <ul className="toc-tree">{(groups.get(parent) ?? []).map(item => <li key={item.id}>
      {groups.has(item.id) ? <>
        <button type="button" className="toc-group" aria-expanded={expanded.has(item.id)} aria-controls={`${id}-${item.id}`} onClick={() => setExpanded(previous => { const next = new Set(previous); if(next.has(item.id))next.delete(item.id);else next.add(item.id);return next; })}>
          <span>{item.title}</span><ChevronDown size={15} aria-hidden="true" />
        </button>
        <div id={`${id}-${item.id}`} hidden={!expanded.has(item.id)}>{expanded.has(item.id) ? <>{item.hasText ? <Link className="toc-group-read" href={item.href}>خواندن متن این بخش</Link> : null}{tree(item.id)}</> : null}</div>
      </> : <Link className="toc-section-link" href={item.href} aria-current={current===item.path?"page":undefined}><span>{item.title}</span>{current===item.path ? <span className="toc-current-dot" aria-hidden="true" /> : null}</Link>}
    </li>)}</ul>;
  }
  return <nav className="original-contents searchable-contents" aria-label="فهرست متن اصلی">
    <div className="toc-search"><Search size={16} aria-hidden="true" /><input aria-label="جست‌وجو در فهرست" placeholder="نام بخش را پیدا کن…" value={query} onChange={event=>setQuery(event.target.value)} autoComplete="off" />{query ? <button type="button" aria-label="پاک کردن جست‌وجوی فهرست" onClick={()=>setQuery("")}><X size={14} /></button> : null}</div>
    {key ? <><p className="toc-result-count" role="status">{results.length.toLocaleString("fa-IR")} بخش پیدا شد</p><ul className="toc-tree toc-results">{results.slice(0,80).map(item=><li key={item.id}><Link href={item.href} className="toc-section-link" aria-current={current===item.path?"page":undefined}><span>{item.title}{item.parentId ? <small>{parents.get(item.parentId)?.title}</small> : null}</span></Link></li>)}</ul>{!results.length ? <p className="toc-empty">بخشی با این نام پیدا نشد.</p> : results.length>80 ? <p className="toc-empty">برای دیدن نتیجهٔ دقیق‌تر، نام کامل‌تری بنویس.</p> : null}</> : tree(null)}
  </nav>;
}
