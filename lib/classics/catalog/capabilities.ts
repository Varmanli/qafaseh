import type { ClassicalWork } from "./types";

export type WorkCapabilityKey =
  | "overview"
  | "original-text"
  | "stories"
  | "characters"
  | "lineage"
  | "dynasties"
  | "search"
  | "sources";

export interface WorkCapabilityDefinition {
  key: WorkCapabilityKey;
  label: string;
  description: string;
  /** Whether the feature route/UI is implemented in the codebase */
  implemented: boolean;
  /** Whether real public content currently exists */
  hasContent: boolean;
  /** Whether this capability depends on an authorized original-text edition */
  requiresAuthorizedText?: boolean;
  /** Relative segment under /classics/works/[slug] (empty string for overview) */
  segment: string;
}

export interface ResolvedWorkCapability extends WorkCapabilityDefinition {
  href: string;
  visible: boolean;
}

const CAPABILITY_METADATA: Record<
  WorkCapabilityKey,
  { label: string; description: string; segment: string }
> = {
  overview: {
    label: "خانه شاهنامه‌سرا",
    description: "آشنایی با اثر، ساختار و جایگاه ادبی",
    segment: "",
  },
  "original-text": {
    label: "متن اصلی",
    description: "مطالعهٔ متن اصلی و فهرست بخش‌ها",
    segment: "read",
  },
  stories: {
    label: "داستان‌ها",
    description: "روایت‌ها و داستان‌های بخش‌بندی‌شده",
    segment: "stories",
  },
  characters: {
    label: "شخصیت‌ها",
    description: "پروندهٔ ناموران، پهلوانان و شهریاران",
    segment: "characters",
  },
  lineage: {
    label: "شجره‌نامه",
    description: "تبارنامه‌ها و پیوندهای خاندانی",
    segment: "lineage",
  },
  dynasties: {
    label: "دوره‌ها و پادشاهان",
    description: "پادشاهی‌ها، دودمان‌ها و ادوار حماسی",
    segment: "dynasties",
  },
  search: {
    label: "جست‌وجو",
    description: "جست‌وجوی تخصصی در محتوای این اثر",
    segment: "search",
  },
  sources: {
    label: "نسخه‌ها و منابع",
    description: "تصحیح‌های مرجع، نسخه‌ها و مستندات",
    segment: "sources",
  },
};

/**
 * Work-specific capability configurations.
 * New literary works (e.g., Golestan, Tarikh-e Beyhaqi, Mantiq al-Tayr) can opt into
 * their relevant capabilities here without hardcoding routes or duplicating shells.
 */
const WORK_CAPABILITY_CONFIG: Record<
  string,
  Array<Pick<WorkCapabilityDefinition, "key" | "implemented" | "hasContent" | "requiresAuthorizedText">>
> = {
  shahnameh: [
    { key: "overview", implemented: true, hasContent: true },
    {
      key: "original-text",
      implemented: true,
      hasContent: true,
      requiresAuthorizedText: true,
    },
    { key: "stories", implemented: true, hasContent: true },
    { key: "characters", implemented: true, hasContent: true },
    { key: "lineage", implemented: true, hasContent: true },
    { key: "dynasties", implemented: true, hasContent: true },
    { key: "search", implemented: true, hasContent: true },
    { key: "sources", implemented: true, hasContent: true },
  ],
};

export function getWorkCapabilityHref(
  slug: string,
  key: WorkCapabilityKey,
  preview?: string,
): string {
  const base = `/classics/works/${encodeURIComponent(slug)}`;
  const segment = CAPABILITY_METADATA[key].segment;
  const path = segment ? `${base}/${segment}` : base;
  if (preview && (key === "original-text" || key === "search")) {
    return `${path}?preview=${encodeURIComponent(preview)}`;
  }
  return path;
}

/**
 * Resolves the visible, authorized navigation capabilities for a literary work.
 * Strictly respects publication-state authorization: `original-text` is never exposed
 * as available unless `hasAuthorizedOriginalText` is explicitly true.
 */
export function resolveWorkCapabilities(
  work: Pick<ClassicalWork, "slug" | "editions" | "referenceIds">,
  options: {
    hasAuthorizedOriginalText?: boolean;
    preview?: string;
  } = {},
): ResolvedWorkCapability[] {
  const { hasAuthorizedOriginalText = false, preview } = options;
  const configured = WORK_CAPABILITY_CONFIG[work.slug];

  const entries: Array<
    Pick<
      WorkCapabilityDefinition,
      "key" | "implemented" | "hasContent" | "requiresAuthorizedText"
    >
  > = configured ?? [
    { key: "overview", implemented: true, hasContent: true },
    {
      key: "original-text",
      implemented: true,
      hasContent: hasAuthorizedOriginalText,
      requiresAuthorizedText: true,
    },
  ];

  return entries.map((entry) => {
    const meta = CAPABILITY_METADATA[entry.key];
    const isAuthorized = entry.requiresAuthorizedText
      ? hasAuthorizedOriginalText
      : true;
    const visible = entry.implemented && entry.hasContent && isAuthorized;

    return {
      ...entry,
      ...meta,
      href: getWorkCapabilityHref(work.slug, entry.key, preview),
      visible,
    };
  });
}

/** Canonical Shahnameh route builders for consistent internal linking and legacy redirects. */
export const SHAHNAMEH_ROUTES = {
  hub: "/classics/works/shahnameh",
  read: "/classics/works/shahnameh/read",
  stories: "/classics/works/shahnameh/stories",
  story: (slug: string) =>
    `/classics/works/shahnameh/stories/${encodeURIComponent(slug)}`,
  characters: "/classics/works/shahnameh/characters",
  character: (slug: string) =>
    `/classics/works/shahnameh/characters/${encodeURIComponent(slug)}`,
  lineage: "/classics/works/shahnameh/lineage",
  dynasties: "/classics/works/shahnameh/dynasties",
  search: "/classics/works/shahnameh/search",
  sources: "/classics/works/shahnameh/sources",
} as const;

export function appendQueryParams(
  basePath: string,
  params: Record<string, string | string[] | undefined>,
  allowedKeys?: readonly string[],
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (allowedKeys && !allowedKeys.includes(key)) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item) search.append(key, item);
      }
    } else if (value) {
      search.set(key, value);
    }
  }
  const qs = search.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}
