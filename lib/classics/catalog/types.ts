/**
 * Extensible domain types for Ghafaseh Classical Literature (قفسه کهن).
 *
 * Designed so author profiles, work detail pages, and the Phase 3 reading
 * engine can seamlessly switch from static metadata to PostgreSQL-backed
 * queries without rewriting UI components.
 */

export type LiteraryCategorySlug =
  | "epic-mythology"
  | "mysticism"
  | "wisdom-ethics"
  | "romance"
  | "poetry"
  | "history-travel"
  | "tales-legends"
  | "philosophy-politics";

export type PublicationStatus =
  | "available"
  | "in_progress"
  | "upcoming"
  | "planned";

export type TextForm = "poetry" | "prose" | "mixed";

export type WorkNavigationTabKey =
  | "overview"
  | "original-text"
  | "toc"
  | "stories"
  | "characters"
  | "commentary"
  | "editions";

export type WorkSectionKind =
  | "book"
  | "chapter"
  | "section"
  | "subsection"
  | "story"
  | "poem";

export interface MediaAsset {
  id: string;
  kind: "illustration" | "manuscript" | "portrait" | "cover" | "ornament";
  src?: string;
  artworkKey?: string;
  alt: string;
  aspectRatio?: string;
  credit?: string;
}

export interface LiteraryReference {
  id: string;
  title: string;
  authorOrEditor?: string;
  publisher?: string;
  year?: string;
  note?: string;
  url?: string;
}

export interface CategoryAccentPalette {
  accentHex: string;
  secondaryHex: string;
  toneLabel: string;
}

export interface LiteraryCategory {
  id: LiteraryCategorySlug;
  slug: LiteraryCategorySlug;
  title: string;
  subtitle: string;
  shortDescription: string;
  introduction: string;
  highlights: string[];
  accent: CategoryAccentPalette;
  artwork: MediaAsset;
  isActiveSection: boolean;
  order: number;
}

export interface ClassicalAuthor {
  id: string;
  slug: string;
  name: string;
  fullName: string;
  era: string;
  birthRegion?: string;
  role: string;
  shortBio: string;
  /** Structured verified biographical paragraphs for /classics/authors/[slug] */
  biographyParagraphs?: string[];
  /** Verified literary significance points */
  literarySignificance?: string[];
  /** Reference IDs linked to LITERARY_REFERENCES */
  referenceIds?: string[];
  categorySlugs: LiteraryCategorySlug[];
  portrait: MediaAsset;
  /** Optional live specialized world URL (e.g. /classics/ferdowsi) */
  activeHref?: string;
  featured?: boolean;
}

export interface WorkCategoryRelation {
  workId: string;
  categorySlug: LiteraryCategorySlug;
  isPrimary: boolean;
  order: number;
  editorialNote?: string;
}

export interface WorkEdition {
  id: string;
  workId: string;
  title: string;
  editor?: string;
  publisher?: string;
  year?: string;
  manuscriptBasis?: string;
  note?: string;
  isDefault: boolean;
}

export interface WorkSection {
  id: string;
  workId: string;
  editionId?: string;
  parentId: string | null;
  slug: string;
  title: string;
  subtitle?: string;
  kind?: WorkSectionKind;
  depth: number;
  order: number;
  /** Optional live destination when a section is already browsable */
  href?: string;
  /** True when original text is not yet imported for this section */
  isUpcoming?: boolean;
}

export interface OriginalTextBlock {
  id: string;
  workId: string;
  editionId: string;
  sectionId: string;
  order: number;
  kind: "couplet" | "prose_paragraph" | "heading" | "rubai" | "note";
  hemistichFirst?: string;
  hemistichSecond?: string;
  body?: string;
  lineNumber?: number;
}

export interface ClassicalWork {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  authorId: string | null;
  authorLabel?: string;
  textForm: TextForm;
  language?: string;
  literaryGenreLabel?: string;
  era: string;
  shortDescription: string;
  introductionParagraphs?: string[];
  status: PublicationStatus;
  statusNote?: string;
  /** Specialized interactive module URL when available (e.g. /classics/ferdowsi) */
  encyclopediaHref?: string;
  /** Backward-compatible primary external/module href */
  href?: string;
  ctaLabel?: string;
  /** Configurable tabs shown on /classics/works/[slug] */
  navigationTabs?: WorkNavigationTabKey[];
  cover: MediaAsset;
  featuredOnHome?: boolean;
  featuredInHeritage?: boolean;
  referenceIds?: string[];
  editions?: WorkEdition[];
  sections?: WorkSection[];
}
