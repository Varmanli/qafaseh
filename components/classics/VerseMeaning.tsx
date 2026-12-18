"use client";
import { BookOpen, Flower, Languages, ScrollText, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

type GlossaryItem = { word: string; meaning: string };

export function VerseMeaning({
  illustrated,
  first,
  second,
  meaning,
  glossary,
  notes,
  isDraft,
  needsHumanReview,
  reviewNote,
}: {
  illustrated?: boolean;
  first: string | null;
  second: string | null;
} & MeaningProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const panel = dialog.current;
    if (!open || !panel) return;

    const mobile = window.matchMedia("(max-width: 640px)");
    const showPanel = () => {
      panel.close();
      if (mobile.matches) {
        panel.showModal();
      } else {
        panel.show();
        trigger.current?.focus({ preventScroll: true });
      }
    };
    showPanel();
    mobile.addEventListener("change", showPanel);
    return () => mobile.removeEventListener("change", showPanel);
  }, [open]);
  return <div className="verse-with-meaning">
    <button ref={trigger} type="button" className="verse-meaning-trigger" aria-label={`${first ?? ""}؛ ${second ?? ""} — ${open ? "بستن شرح بیت" : "نمایش شرح بیت"}`} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
      <span className={illustrated?"gl-pair":"hemistich-pair"}><span>{first}</span><Flower className="verse-center-ornament" size={19} strokeWidth={1.8} aria-hidden="true" /><span>{second}</span></span>
    </button>
    {open ? <dialog
      ref={dialog}
      id={id}
      className="verse-meaning-panel"
      dir="rtl"
      aria-label="توضیح بیت"
      onClose={(event) => {
        if (!event.currentTarget.open) {
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && event.currentTarget.matches(":modal")) {
          event.currentTarget.close();
        }
      }}
    >
      <div className="verse-meaning-inner">
        <header className="verse-meaning-sheet-header">
          <h2><BookOpen size={21} aria-hidden="true" /> توضیح بیت</h2>
          <button type="button" aria-label="بستن توضیح بیت" onClick={() => dialog.current?.close()}>
            <X size={23} aria-hidden="true" />
          </button>
        </header>
        <blockquote className="verse-meaning-sheet-verse">
          <span>{first}</span>
          <span>{second}</span>
        </blockquote>
        <VerseMeaningTabs active={active} setActive={setActive} meaning={meaning} glossary={glossary} notes={notes} isDraft={isDraft} needsHumanReview={needsHumanReview} reviewNote={reviewNote} />
      </div>
    </dialog> : null}
  </div>;
}

type MeaningProps = {
  meaning?: string;
  glossary?: GlossaryItem[];
  notes?: string;
  isDraft?: boolean;
  needsHumanReview?: boolean;
  reviewNote?: string;
};

export function VerseMeaningTabs({
  meaning, glossary, notes, isDraft, needsHumanReview, reviewNote, active, setActive, meaningLabel = "شرح بیت",
}: MeaningProps & { active: number; setActive: (index: number) => void; meaningLabel?: string }) {
  const id = useId();
  const tabs = [
    { label: meaningLabel, icon: BookOpen },
    { label: "واژگان دشوار", icon: Languages },
  ];
  return <>
    <div className="verse-meaning-tabs" role="tablist" aria-label="شرح و واژگان">
      {tabs.map(({ label, icon: Icon }, index) => (
        <button
          key={label}
          type="button"
          role="tab"
          id={`${id}-tab-${index}`}
          aria-controls={`${id}-panel-${index}`}
          aria-selected={active === index}
          tabIndex={active === index ? 0 : -1}
          onClick={() => setActive(index)}
          onKeyDown={(event) => {
            const { key } = event;
            if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(key)) return;
            event.preventDefault();
            const next = key === "Home" ? 0 : key === "End" ? 1 : 1 - index;
            setActive(next);
            document.getElementById(`${id}-tab-${next}`)?.focus({ preventScroll: true });
          }}
        >
          <Icon size={17} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
    <div className="verse-meaning-content" role="tabpanel" id={`${id}-panel-0`} aria-labelledby={`${id}-tab-0`} hidden={active !== 0} tabIndex={0}>
      {isDraft ? <span className="verse-meaning-draft">پیش‌نویس</span> : null}
      <p>{meaning || "معنی هنوز افزوده نشده است."}</p>
      {notes ? <div className="verse-meaning-note">
        <strong><ScrollText size={16} aria-hidden="true" /> توضیح تکمیلی</strong>
        <p>{notes}</p>
      </div> : null}
    </div>
    <div className="verse-meaning-content" role="tabpanel" id={`${id}-panel-1`} aria-labelledby={`${id}-tab-1`} hidden={active !== 1} tabIndex={0}>
      {glossary?.length ? <dl className="verse-meaning-glossary">
        {glossary.map((item, index) => (
          <div key={`${item.word}-${index}`}><dt>{item.word}</dt><dd>{item.meaning}</dd></div>
        ))}
      </dl> : <p>هنوز واژه‌ای ثبت نشده است.</p>}
    </div>
    {needsHumanReview ? <p className="mt-2.5 text-sm text-[var(--kohan-gold)]">نیازمند بازبینی انسانی{reviewNote ? `: ${reviewNote}` : ""}</p> : null}
  </>;
}
