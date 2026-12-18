"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import type { ReaderSettings } from "./reading-mode/ReaderControls";

export type Painting = { image: string; imageAlt: string; imageCaption: string };
export type Position = {
  slug: string;
  page?: number;
  anchor?: string;
  offset?: number;
  fraction: number;
  mode: string;
  focus: boolean;
};
type Library = {
  last?: Position;
  read: string[];
  favorites: string[];
  settings?: ReaderSettings;
  hints?: boolean;
  commentary?: boolean;
  narrative?: boolean;
};
export const golestanKey = "golestan-reader-v1";
export function library(key = golestanKey): Library {
  let saved: Partial<Library> = {};
  try {
    saved = JSON.parse(localStorage.getItem(key) || "{}") || {};
  } catch {}
  return {
    ...saved,
    read: Array.isArray(saved.read) ? saved.read : [],
    favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
  };
}
export function save(value: Partial<Library>, key = golestanKey) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...library(key), ...value }));
  } catch {}
}

export function Rosette() {
  return (
    <svg
      viewBox="-25 -25 50 50"
      width="32"
      height="32"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + 45 * i + ")"}
          d="M0 -23Q-11 -11 0 -4Q11 -11 0 -23ZM0 -17L0 -9"
        />
      ))}
      <circle r="4" fill="currentColor" />
    </svg>
  );
}

export function Panel({
  title,
  kind,
  close,
  children,
  position,
}: {
  title: string;
  kind: string;
  close: () => void;
  children: ReactNode;
  position?: { left: number; top: number };
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={"gl-panel gl-" + kind}
      ref={ref}
      aria-label={title}
      style={position}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <button className="gl-close" onClick={close} aria-label="بستن">
          <X size={21} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Lightbox({ art, close }: { art: Painting; close: () => void }) {
  return (
    <Panel kind="lightbox" title={art.imageAlt || "نگارهٔ اثر"} close={close}>
      <Image src={art.image} alt={art.imageAlt} width={1920} height={960} unoptimized />
      <p>{art.imageCaption}</p>
    </Panel>
  );
}
