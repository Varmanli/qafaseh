"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { BookOpen, Feather, Sparkles, Users } from "lucide-react";

const icons = { biography: Feather, works: BookOpen, related: Users, significance: Sparkles };
type TabKey = keyof typeof icons;

export function AuthorProfileTabs({ tabs }: {
  tabs: { key: TabKey; label: string; content: ReactNode }[];
}) {
  const [active, setActive] = useState<TabKey>("biography");
  const id = useId();

  useEffect(() => {
    const openWorks = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element) || !event.target.closest("[data-author-works-tab]")) return;
      event.preventDefault();
      setActive("works");
    };
    document.addEventListener("click", openWorks);
    return () => document.removeEventListener("click", openWorks);
  }, []);

  return <div className="author-tabs">
    <div className="author-tabs-list" role="tablist" aria-label="بخش‌های پروندهٔ نویسنده">
      {tabs.map((tab, index) => {
        const Icon = icons[tab.key];
        return <button key={tab.key} type="button" role="tab" id={`${id}-${tab.key}-tab`}
          aria-selected={active === tab.key} aria-controls={`${id}-${tab.key}-panel`}
          tabIndex={active === tab.key ? 0 : -1}
          onClick={() => setActive(tab.key)}
          onKeyDown={event => {
            let next = index;
            if (event.key === "ArrowLeft") next = (index + 1) % tabs.length;
            else if (event.key === "ArrowRight") next = (index - 1 + tabs.length) % tabs.length;
            else if (event.key === "Home") next = 0;
            else if (event.key === "End") next = tabs.length - 1;
            else return;
            event.preventDefault();
            setActive(tabs[next].key);
            document.getElementById(`${id}-${tabs[next].key}-tab`)?.focus({ preventScroll: true });
          }}><Icon size={18} aria-hidden="true" /><span>{tab.label}</span></button>;
      })}
    </div>
    {tabs.map(tab => <div key={tab.key} role="tabpanel" id={`${id}-${tab.key}-panel`}
      aria-labelledby={`${id}-${tab.key}-tab`} hidden={active !== tab.key} tabIndex={0}>
      {active === tab.key ? tab.content : null}
    </div>)}
  </div>;
}
