"use client";

import { useSyncExternalStore } from "react";

export const readerSizes = [18, 22, 26, 30];
export const defaultSizes = { size: 22, mobileSize: 18 };
const mobileQuery = "(max-width: 760px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function useReaderSizeKey() {
  const mobile = useSyncExternalStore(subscribe, () => window.matchMedia(mobileQuery).matches, () => false);
  return mobile ? "mobileSize" : "size";
}

export function savedSizes(saved: Partial<typeof defaultSizes>) {
  const size = saved.size && readerSizes.includes(saved.size) ? saved.size : defaultSizes.size;
  // Older readers saved 22 even when the user never changed the font size.
  const mobileSize = saved.mobileSize ?? (size !== defaultSizes.size ? size : defaultSizes.mobileSize);
  return { size, mobileSize: readerSizes.includes(mobileSize) ? mobileSize : defaultSizes.mobileSize };
}

export function resetReaderSettings<T extends typeof defaultSizes>(defaults: T, settings: T, sizeKey: keyof typeof defaultSizes) {
  const otherSize = sizeKey === "size" ? "mobileSize" : "size";
  return { ...defaults, [otherSize]: settings[otherSize] };
}
