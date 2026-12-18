import type { SectionHeading } from "./store";

export const ERA_STARTS = new Map([
  ["shahname/aghaz", "آغاز کتاب"],
  ["shahname/qmars", "پیشدادیان"],
  ["shahname/kqobad", "کیانیان"],
  ["shahname/darab", "تاریخی"],
]);

export function sectionLabel(title: string) {
  const match = title.match(/^(بخش\s+[۰-۹0-9]+)\s*[-–—]\s*(.+)$/u);
  return match ? { number: match[1], title: match[2] } : { number: "", title };
}

export function shahnamehGroups<T extends SectionHeading>(sections: T[]) {
  const chapters = new Map<string, string>();
  const eras = [...ERA_STARTS.values()];
  let chapter = 0;
  return sections.flatMap((section) => {
    if (!section.has_text) {
      chapters.set(section.id, section.title);
      const era = ERA_STARTS.get(section.full_path);
      if (era) chapter = eras.indexOf(era);
      return [];
    }
    const { number, title } = sectionLabel(section.title);
    const parent = chapters.get(section.parent_id ?? "") ?? eras[chapter];
    return [{ section, chapter, parent, title, label: [parent, number].filter(Boolean).join(" · ") }];
  });
}
