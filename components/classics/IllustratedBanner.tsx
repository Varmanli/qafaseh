import Image from "next/image";
import type { ReactNode } from "react";
import { Rosette } from "./IllustratedShared";
import "./illustrated.css";

export function IllustratedBanner({
  art,
  title,
  children,
}: {
  art: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <header className="gl gl-hero gl-banner" dir="rtl">
      <div className="gl-art">
        <Image
          src={art}
          fill
          alt=""
          sizes="(max-width:740px) 100vw, 680px"
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <div className="gl-hero-copy">
        <div className="gl-flourish">
          <Rosette />
        </div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
    </header>
  );
}
