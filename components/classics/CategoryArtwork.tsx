import type { LiteraryCategorySlug } from "@/lib/classics/catalog";

interface CategoryArtworkProps {
  artworkKey?: string;
  className?: string;
  compact?: boolean;
}

/**
 * Refined, replaceable Persian architectural & geometric SVG motifs.
 * Uses current category CSS tokens (--kohan-cat-accent, --kohan-cat-secondary)
 * so every motif harmonizes automatically with both light and dark themes.
 */
export function CategoryArtwork({
  artworkKey = "epic-mythology",
  className = "",
  compact = false,
}: CategoryArtworkProps) {
  const key = artworkKey as LiteraryCategorySlug | "hero-manuscript";

  return (
    <svg
      viewBox={compact ? "0 0 240 160" : "0 0 420 260"}
      fill="none"
      aria-hidden="true"
      className={className}
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Subtle manuscript paper wash */}
      <rect
        width="100%"
        height="100%"
        fill="var(--kohan-surface-subtle)"
      />
      <rect
        x="10"
        y="10"
        width={compact ? "220" : "400"}
        height={compact ? "140" : "240"}
        stroke="var(--kohan-border-ornament)"
        strokeWidth="1"
      />
      <rect
        x="16"
        y="16"
        width={compact ? "208" : "388"}
        height={compact ? "128" : "228"}
        stroke="var(--kohan-border)"
        strokeWidth="0.75"
      />

      {key === "hero-manuscript" && (
        <g>
          {/* Pointed Persian arch (طاق ایرانی) */}
          <path
            d="M110 244 V136 C110 82 158 46 210 26 C262 46 310 82 310 136 V244"
            stroke="var(--kohan-gold)"
            strokeWidth="1.5"
            fill="var(--kohan-gold-soft)"
            fillOpacity="0.45"
          />
          <path
            d="M126 244 V140 C126 94 166 62 210 44 C254 62 294 94 294 140 V244"
            stroke="var(--kohan-border-ornament)"
            strokeWidth="1"
          />
          {/* Shamsa (شمسه) eight-pointed medallion */}
          <g transform="translate(210 132)">
            <circle r="54" stroke="var(--kohan-gold)" strokeWidth="1" strokeOpacity="0.55" />
            <circle r="40" stroke="var(--kohan-cat-accent)" strokeWidth="1.25" strokeOpacity="0.75" />
            <rect
              x="-28"
              y="-28"
              width="56"
              height="56"
              stroke="var(--kohan-gold)"
              strokeWidth="1.2"
            />
            <rect
              x="-28"
              y="-28"
              width="56"
              height="56"
              transform="rotate(45)"
              stroke="var(--kohan-cat-accent)"
              strokeWidth="1.2"
            />
            <circle r="11" fill="var(--kohan-gold)" fillOpacity="0.28" stroke="var(--kohan-gold)" strokeWidth="1" />
            <circle r="3.5" fill="var(--kohan-cat-accent)" />
          </g>
          {/* Subtle corner spandrels */}
          <path d="M16 54 Q54 54 54 16" stroke="var(--kohan-border-ornament)" strokeWidth="1" />
          <path d="M404 54 Q366 54 366 16" stroke="var(--kohan-border-ornament)" strokeWidth="1" />
          <path d="M16 206 Q54 206 54 244" stroke="var(--kohan-border-ornament)" strokeWidth="1" />
          <path d="M404 206 Q366 206 366 244" stroke="var(--kohan-border-ornament)" strokeWidth="1" />
        </g>
      )}

      {key === "epic-mythology" && (
        <g transform={compact ? "translate(120 80) scale(0.62)" : "translate(210 130)"}>
          {/* Ceremonial Persian shield & radiant Simorgh wing arcs */}
          <circle r="76" fill="var(--kohan-cat-soft)" />
          <circle r="68" stroke="var(--kohan-cat-accent)" strokeWidth="1.5" />
          <circle r="54" stroke="var(--kohan-cat-secondary)" strokeWidth="1" strokeDasharray="3 4" />
          <polygon
            points="0,-58 14,-16 58,0 14,16 0,58 -14,16 -58,0 -14,-16"
            stroke="var(--kohan-cat-accent)"
            strokeWidth="1.4"
            fill="var(--kohan-cat-soft)"
          />
          <polygon
            points="0,-38 9,-9 38,0 9,9 0,38 -9,9 -38,0 -9,-9"
            transform="rotate(45)"
            stroke="var(--kohan-cat-secondary)"
            strokeWidth="1.2"
          />
          <circle r="10" fill="var(--kohan-cat-accent)" fillOpacity="0.85" />
          <path d="M-132 0 H-82 M82 0 H132" stroke="var(--kohan-cat-secondary)" strokeWidth="1" />
        </g>
      )}

      {key === "mysticism" && (
        <g transform={compact ? "translate(120 80) scale(0.62)" : "translate(210 130)"}>
          {/* Turquoise dome & concentric celestial orbits */}
          <circle r="74" fill="var(--kohan-cat-soft)" />
          <circle r="66" stroke="var(--kohan-cat-accent)" strokeWidth="1.3" />
          <circle r="48" stroke="var(--kohan-cat-secondary)" strokeWidth="1.1" />
          <circle r="30" stroke="var(--kohan-cat-accent)" strokeWidth="1.1" />
          <path
            d="M0 -66 C26 -42 26 42 0 66 C-26 42 -26 -42 0 -66 Z"
            stroke="var(--kohan-cat-accent)"
            strokeWidth="1.2"
          />
          <path
            d="M-66 0 C-42 -26 42 -26 66 0 C42 26 -42 26 -66 0 Z"
            stroke="var(--kohan-cat-secondary)"
            strokeWidth="1.2"
          />
          <circle r="7" fill="var(--kohan-cat-accent)" />
        </g>
      )}

      {key === "wisdom-ethics" && (
        <g transform={compact ? "translate(120 80) scale(0.62)" : "translate(210 130)"}>
          {/* Persian garden (چهارباغ) & stylized cypress (سرو) */}
          <rect x="-86" y="-66" width="172" height="132" fill="var(--kohan-cat-soft)" stroke="var(--kohan-cat-accent)" strokeWidth="1.2" />
          <line x1="0" y1="-66" x2="0" y2="66" stroke="var(--kohan-cat-secondary)" strokeWidth="1" strokeDasharray="3 4" />
          <line x1="-86" y1="0" x2="86" y2="0" stroke="var(--kohan-cat-secondary)" strokeWidth="1" strokeDasharray="3 4" />
          <path
            d="M0 -50 C24 -24 28 16 0 46 C-28 16 -24 -24 0 -50 Z"
            fill="var(--kohan-cat-accent)"
            fillOpacity="0.16"
            stroke="var(--kohan-cat-accent)"
            strokeWidth="1.5"
          />
          <path d="M0 -36 V36" stroke="var(--kohan-cat-secondary)" strokeWidth="1.2" />
          <circle cy="-50" r="3" fill="var(--kohan-cat-secondary)" />
        </g>
      )}

      {key === "romance" && (
        <g transform={compact ? "translate(120 80) scale(0.62)" : "translate(210 130)"}>
          {/* Interlocking twin arches & rose rosette */}
          <circle cx="-26" cy="0" r="52" fill="var(--kohan-cat-soft)" stroke="var(--kohan-cat-accent)" strokeWidth="1.3" />
          <circle cx="26" cy="0" r="52" fill="var(--kohan-cat-soft)" stroke="var(--kohan-cat-secondary)" strokeWidth="1.3" />
          <circle cx="0" cy="0" r="22" stroke="var(--kohan-cat-accent)" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="6" fill="var(--kohan-cat-accent)" />
        </g>
      )}

      {key === "poetry" && (
        <g transform={compact ? "translate(120 80) scale(0.62)" : "translate(210 130)"}>
          {/* Framed couplet manuscript layout (چلیپا) */}
          <rect x="-92" y="-62" width="184" height="124" fill="var(--kohan-cat-soft)" stroke="var(--kohan-cat-accent)" strokeWidth="1.2" />
          <line x1="-64" y1="-26" x2="-8" y2="-26" stroke="var(--kohan-cat-accent)" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="8" y1="-26" x2="64" y2="-26" stroke="var(--kohan-cat-accent)" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="-64" y1="0" x2="-8" y2="0" stroke="var(--kohan-cat-secondary)" strokeWidth="2" strokeLinecap="round" />
          <line x1="8" y1="0" x2="64" y2="0" stroke="var(--kohan-cat-secondary)" strokeWidth="2" strokeLinecap="round" />
          <line x1="-64" y1="26" x2="-8" y2="26" stroke="var(--kohan-cat-accent)" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="8" y1="26" x2="64" y2="26" stroke="var(--kohan-cat-accent)" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="0,-46 5,-41 0,-36 -5,-41" fill="var(--kohan-cat-secondary)" />
          <polygon points="0,36 5,41 0,46 -5,41" fill="var(--kohan-cat-secondary)" />
        </g>
      )}

      {key === "history-travel" && (
        <g transform={compact ? "translate(120 80) scale(0.62)" : "translate(210 130)"}>
          {/* Persian astrolabe & compass meridian */}
          <circle r="68" fill="var(--kohan-cat-soft)" stroke="var(--kohan-cat-accent)" strokeWidth="1.4" />
          <circle r="50" stroke="var(--kohan-cat-secondary)" strokeWidth="1" />
          <ellipse rx="68" ry="26" stroke="var(--kohan-cat-accent)" strokeWidth="1" />
          <ellipse rx="26" ry="68" stroke="var(--kohan-cat-secondary)" strokeWidth="1" />
          <line x1="-88" y1="0" x2="88" y2="0" stroke="var(--kohan-cat-accent)" strokeWidth="1" />
          <line x1="0" y1="-82" x2="0" y2="82" stroke="var(--kohan-cat-accent)" strokeWidth="1" />
          <circle r="6" fill="var(--kohan-cat-secondary)" />
        </g>
      )}

      {key === "tales-legends" && (
        <g transform={compact ? "translate(120 80) scale(0.62)" : "translate(210 130)"}>
          {/* Night crescent, lantern arch & storytelling stars */}
          <path
            d="M-64 66 V-12 C-64 -44 -34 -64 0 -76 C34 -64 64 -44 64 -12 V66 Z"
            fill="var(--kohan-cat-soft)"
            stroke="var(--kohan-cat-accent)"
            strokeWidth="1.4"
          />
          <path
            d="M12 -32 A26 26 0 1 0 12 20 A20 20 0 1 1 12 -32 Z"
            fill="var(--kohan-cat-secondary)"
            fillOpacity="0.85"
          />
          <circle cx="24" cy="-22" r="3" fill="var(--kohan-cat-accent)" />
          <circle cx="34" cy="-4" r="2" fill="var(--kohan-cat-secondary)" />
          <circle cx="-26" cy="-34" r="2.5" fill="var(--kohan-cat-secondary)" />
        </g>
      )}

      {key === "philosophy-politics" && (
        <g transform={compact ? "translate(120 80) scale(0.62)" : "translate(210 130)"}>
          {/* Octagonal hall of state & architectural symmetry */}
          <polygon
            points="0,-68 48,-48 68,0 48,48 0,68 -48,48 -68,0 -48,-48"
            fill="var(--kohan-cat-soft)"
            stroke="var(--kohan-cat-accent)"
            strokeWidth="1.4"
          />
          <polygon
            points="0,-46 32,-32 46,0 32,32 0,46 -32,32 -46,0 -32,-32"
            stroke="var(--kohan-cat-secondary)"
            strokeWidth="1.2"
          />
          <line x1="-46" y1="0" x2="46" y2="0" stroke="var(--kohan-cat-accent)" strokeWidth="1" />
          <line x1="0" y1="-46" x2="0" y2="46" stroke="var(--kohan-cat-accent)" strokeWidth="1" />
          <rect x="-12" y="-12" width="24" height="24" transform="rotate(45)" fill="var(--kohan-cat-secondary)" fillOpacity="0.35" stroke="var(--kohan-cat-secondary)" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
