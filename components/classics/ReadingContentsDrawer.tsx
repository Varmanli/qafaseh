"use client";
import { ListTree, X } from "lucide-react";
import { useRef, type ReactNode } from "react";
export function ReadingContentsDrawer({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <div className="mobile-reading-contents"><button type="button" className="reading-contents-trigger" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <ListTree size={17} aria-hidden="true" />
      فهرست مطالب
    </button>
    <dialog ref={dialog} aria-label="فهرست مطالب" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <header className="reading-contents-header">
        <span><ListTree size={18} aria-hidden="true" /> فهرست مطالب</span>
        <button type="button" aria-label="بستن فهرست مطالب" autoFocus onClick={() => dialog.current?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div onClick={e => { if ((e.target as HTMLElement).closest("a")) dialog.current?.close(); }}>{children}</div>
    </dialog></div>;
}
