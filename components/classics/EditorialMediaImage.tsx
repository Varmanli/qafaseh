"use client";

import { useState } from "react";
import { resolveClassicsImage, CLASSICS_IMAGE_FALLBACK } from "@/lib/classics/ferdowsi/image-fallback";

// Crop the named character from an illustrated section if the legacy portrait is missing.
const characterScenes = new Map([
  ["کیومرث", { src: "/classics/artwork/sections/shahnameh-13.webp", position: "45% center" }],
  ["فریدون", { src: "/classics/artwork/sections/shahnameh-32.webp", position: "8% center" }],
]);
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
  const [failed, setFailed] = useState<string>();
  const cleanSrc = src?.trim() || "";
  const isFallbackSvg = cleanSrc.endsWith("image-unavailable.svg");
  const unavailable = !cleanSrc || isFallbackSvg || resolveClassicsImage(cleanSrc) === CLASSICS_IMAGE_FALLBACK;
  const scene = variant === "character" && unavailable ? characterScenes.get(label.trim()) : undefined;
  const image = scene?.src ?? (unavailable ? "" : cleanSrc);
  const showImage = Boolean(image && failed !== image);

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        style={scene ? {objectPosition:scene.position} : undefined}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(image)}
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
