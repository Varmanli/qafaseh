"use client";
import { useId, useState, type ReactNode } from "react";
import { BookOpen, ScrollText, Users } from "lucide-react";

export function ReadingSectionTabs({ text, narrative, characters, initialMode }: { text: ReactNode; narrative: ReactNode; characters: ReactNode; initialMode?: "narrative" }) {
  const [active, setActive] = useState(initialMode === "narrative" ? 1 : 0);
  const id = useId();
  const tabs = [
    { label: "متن اصلی", icon: BookOpen, content: text },
    { label: "روایت روان", icon: ScrollText, content: narrative },
    { label: "شخصیت‌ها", icon: Users, content: characters },
  ];
  return <div className="reading-section-tabs">
    <div className="reading-section-tablist" role="tablist" aria-label="محتوای این بخش" dir="rtl">
      {tabs.map((tab,index) => <button type="button" role="tab" key={tab.label} id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`} aria-selected={active===index} tabIndex={active===index?0:-1}
        onClick={()=>setActive(index)} onKeyDown={event=>{
          const next=event.key==="ArrowLeft"?(index+1)%3:event.key==="ArrowRight"?(index+2)%3:event.key==="Home"?0:event.key==="End"?2:null;
          if(next===null)return;
          event.preventDefault();setActive(next);document.getElementById(`${id}-tab-${next}`)?.focus({preventScroll:true});
        }}><tab.icon size={18} strokeWidth={1.6} aria-hidden="true" /><span>{tab.label}</span></button>)}
    </div>
    {tabs.map((tab,index)=><div key={tab.label} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} hidden={active!==index} tabIndex={0} data-reading-mode={index === 1 ? "narrative" : undefined} className="reading-section-tabpanel">{tab.content}</div>)}
  </div>;
}
