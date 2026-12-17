"use client";

import { useState } from "react";
import { BookOpen, User } from "lucide-react";

interface EditorialMediaImageProps {
  src?: string | null;
  alt: string;
  label: string;
  variant: "story" | "character";
  className?: string;
}

/**
 * Displays existing story/character artwork when available and falls back
 * gracefully to an intentional monochrome editorial placeholder if missing or
 * unavailable in the current environment — never an empty teal box or broken icon.
 */
export function EditorialMediaImage({
  src,
  alt,
  label,
  variant,
  className = "",
}: EditorialMediaImageProps) {
  const [failed, setFailed] = useState(false);
  const cleanSrc = src?.trim() || "";
  const isFallbackSvg = cleanSrc.endsWith("image-unavailable.svg");
  const showImage = Boolean(cleanSrc && !failed && !isFallbackSvg);

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cleanSrc}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`editorial-media-fallback editorial-media-fallback--${variant}`}
      aria-hidden="true"
    >
      <span className="editorial-media-fallback-icon">
        {variant === "story" ? (
          <BookOpen size={22} strokeWidth={1.4} />
        ) : (
          <User size={24} strokeWidth={1.4} />
        )}
      </span>
      <span className="editorial-media-fallback-label">{label}</span>
    </div>
  );
}
