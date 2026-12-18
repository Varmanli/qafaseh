"use client";

import dynamic from "next/dynamic";
import { Maximize2 } from "lucide-react";
import { useState } from "react";

const LightboxViewer = dynamic(
  () =>
    import("@/components/classics/ferdowsi/lightbox-viewer").then(
      (module) => module.LightboxViewer,
    ),
  { ssr: false },
);

export function ReaderCoverFullscreenButton({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="reader-cover-fullscreen"
        aria-label="نمایش تمام‌صفحهٔ تصویر"
        title="نمایش تمام‌صفحهٔ تصویر"
        onClick={() => setOpen(true)}
      >
        <Maximize2 size={17} aria-hidden="true" />
      </button>
      {open ? (
        <LightboxViewer
          open
          close={() => setOpen(false)}
          slides={[{ src, alt }]}
        />
      ) : null}
    </>
  );
}
