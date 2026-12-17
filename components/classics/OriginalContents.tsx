import type { SectionHeading } from "@/lib/classics/text/store";
import { sectionHref } from "@/lib/classics/text/store";
import { SearchableContents } from "./SearchableContents";

export function OriginalContents({ sections, slug, current, preview }: { sections: SectionHeading[]; slug: string; current?: string; preview?: string }) {
  const root = slug === "shahnameh" ? sections.find(section => section.parent_id === null && !section.has_text && section.title === "شاهنامه") : undefined;
  const items = sections.filter(section => section.id !== root?.id).map(section => ({
    id: section.id, parentId: section.parent_id === root?.id ? null : section.parent_id,
    path: section.full_path, title: section.title, hasText: section.has_text,
    href: sectionHref(slug, section.full_path, preview),
  }));
  return <SearchableContents key={current ?? slug} items={items} current={current} />;
}
