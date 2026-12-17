# Phase 7 — Unified Literary Experience & Shahnameh Information Architecture

Date: 2026-12-01  
Platform: **Ghafaseh Classical Literature (قفسه کهن)**

---

## 1. Previous Architecture & Identified Fragmentation

Before Phase 7, visitors exploring Shahnameh encountered several disconnected destinations that felt like separate products:

- **Competing landing pages**: `/classics/works/shahnameh` (catalog work detail) and `/classics/ferdowsi` (legacy «شاهنامه‌سرا» standalone homepage) competed as primary entry points.
- **Duplicate headers, footers, and branding**: `/classics/ferdowsi/**` rendered its own `SiteLayout` header/footer and «شاهنامه‌سرا» brand rather than Ghafaseh Classical (`ClassicalShell`).
- **Conflicting navigation & breadcrumbs**: Story, character, genealogy, and search pages under `/classics/ferdowsi/**` led back to `/classics/ferdowsi` rather than `/classics/works/shahnameh`, while the original-text reader lived under `/classics/works/shahnameh/read`.
- **Fragmented search**: Global search (`/classics/search`), legacy encyclopedia search (`/classics/ferdowsi/search`), and original-text search (`/classics/works/shahnameh/text-search`) had inconsistent URLs and branding.
- **Ambiguous author vs. work actions**: Ferdowsi's author profile (`/classics/authors/ferdowsi`) displayed two competing CTAs («صفحهٔ اثر شاهنامه» and «دانشنامهٔ شاهنامه‌سرا»).

---

## 2. New Unified Architecture

### Unified Literary Hierarchy

```text
Ghafaseh Classical (/classics)
 ├── Literary Categories (/classics/categories/[slug])
 ├── Authors Directory (/classics/authors) → Author Profile (/classics/authors/ferdowsi)
 ├── Works Directory (/classics/works)
 │    └── Individual Literary Work Hub (/classics/works/shahnameh)
 │         ├── Original Text (/classics/works/shahnameh/read/[[...section]]) [publication-gated]
 │         ├── Stories (/classics/works/shahnameh/stories & /[slug])
 │         ├── Characters (/classics/works/shahnameh/characters & /[slug])
 │         ├── Genealogies (/classics/works/shahnameh/lineage)
 │         ├── Dynasties & Periods (/classics/works/shahnameh/dynasties)
 │         ├── Work-Specific Search (/classics/works/shahnameh/search)
 │         └── Editions & Sources (/classics/works/shahnameh/sources)
 └── Global Literary Search (/classics/search)
```

### Author vs. Work Separation

- **Author Profile (`/classics/authors/ferdowsi`)**: Focuses on Ferdowsi's biography, historical context, literary significance, references, and works — with a single clear CTA («ورود به شاهنامه») leading directly to `/classics/works/shahnameh`.
- **Literary Work Hub (`/classics/works/shahnameh`)**: Single canonical entry point for all Shahnameh content (introduction, stories, characters, genealogies, dynasties, work search, editions/sources, and publication-gated original text), with a direct link back to Ferdowsi's author profile.

### Reusable Work Shell (`LiteraryWorkShell`)

Implemented in `components/classics/LiteraryWorkShell.tsx` and `app/classics/work-shell.css`:

- Wraps `ClassicalShell` (`directory` mode) — preserving the single approved Ghafaseh Classical header, warm ivory / deep charcoal + green theme, Persian teal accents, and `ClassicalHomeFooter`.
- Provides canonical breadcrumbs (`قفسه / قفسه کهن / <category> / <work> / <section>`), compact work identity bar, and responsive horizontal work-level navigation (`overflow-x: auto` on mobile without page overflow).
- Wraps preserved encyclopedia components in `SiteChromeProvider` and `ClassicsWorld` without reviving the legacy `SiteLayout` header/footer.

### Extensible Work Capability Model (`lib/classics/catalog/capabilities.ts`)

- Defines `WorkCapabilityKey` (`overview`, `original-text`, `stories`, `characters`, `lineage`, `dynasties`, `search`, `sources`) separating `implemented`, `hasContent`, and `requiresAuthorizedText`.
- `resolveWorkCapabilities(work, { hasAuthorizedOriginalText, preview })` guarantees that unpublished `original-text` tabs are never shown to public visitors, while allowing future works (Golestan, Tarikh-e Beyhaqi, Mantiq al-Tayr, etc.) to opt into their relevant capabilities without hardcoding Shahnameh-only logic.

---

## 3. Route Migration Table

| Previous URL | New Canonical URL | Strategy | Verification |
| --- | --- | --- | --- |
| `/classics/ferdowsi` | `/classics/works/shahnameh` | `permanentRedirect` (308) | Verified live → HTTP 200 on target |
| `/classics/ferdowsi/stories` | `/classics/works/shahnameh/stories` | `permanentRedirect` (308, preserves query params) | Verified live → HTTP 200 on target |
| `/classics/ferdowsi/stories/[slug]` | `/classics/works/shahnameh/stories/[slug]` | Existence check (`notFound()` on missing) → `permanentRedirect` (308) | Verified missing slug returns HTTP 404 |
| `/classics/ferdowsi/characters` | `/classics/works/shahnameh/characters` | `permanentRedirect` (308, preserves query params) | Verified live → HTTP 200 on target |
| `/classics/ferdowsi/characters/[slug]` | `/classics/works/shahnameh/characters/[slug]` | Existence check (`notFound()` on missing) → `permanentRedirect` (308) | Preserves slugs & 404s on missing |
| `/classics/ferdowsi/lineage` | `/classics/works/shahnameh/lineage` | `permanentRedirect` (308, preserves `?character=`) | Verified live → HTTP 200 on target |
| `/classics/ferdowsi/search` | `/classics/works/shahnameh/search` | `permanentRedirect` (308, preserves `?q=&type=`) | Verified live `?q=رستم` preserved |
| `/classics/ferdowsi/about` | `/classics/works/shahnameh/sources` | `permanentRedirect` (308) | Verified target HTTP 200 |
| `/classics/ferdowsi/uploads/[...path]` | Preserved unchanged | Internal media handler | Untouched |
| `/classics/ferdowsi/lineages/approved` | Preserved unchanged | Internal data endpoint | Untouched |
| `/admin/classics/ferdowsi/**` & `/api/classics/ferdowsi/**` | Preserved unchanged | Admin/API boundary | Untouched, never redirected |

---

## 4. Implementation Summary

### Created Files
- `lib/classics/catalog/capabilities.ts`
- `lib/classics/catalog/capabilities.test.ts`
- `components/classics/LiteraryWorkShell.tsx`
- `components/classics/ShahnamehWorkHub.tsx`
- `app/classics/work-shell.css`
- `app/classics/works/shahnameh/stories/page.tsx`
- `app/classics/works/shahnameh/stories/[slug]/page.tsx`
- `app/classics/works/shahnameh/characters/page.tsx`
- `app/classics/works/shahnameh/characters/[slug]/page.tsx`
- `app/classics/works/shahnameh/lineage/page.tsx`
- `app/classics/works/shahnameh/dynasties/page.tsx`
- `app/classics/works/shahnameh/search/page.tsx`
- `app/classics/works/shahnameh/sources/page.tsx`

### Modified Files
- `app/classics/works/[slug]/page.tsx` (renders `ShahnamehWorkHub` for `shahnameh`)
- `app/classics/works/[slug]/read/[[...section]]/page.tsx` (added compact work context bar & breadcrumbs inside `ClassicalShell directory`, preserving all security gates)
- `app/classics/authors/[slug]/page.tsx` (removed competing «دانشنامهٔ شاهنامه‌سرا» CTA on Ferdowsi profile)
- `app/classics/ferdowsi/{page,stories/page,stories/[slug]/page,characters/page,characters/[slug]/page,lineage/page,search/page,about/page}.tsx` (canonical permanent redirects)
- `app/classics/sitemap.ts` (emits canonical `/classics/works/shahnameh/**` URLs; excludes unpublished text routes)
- `proxy.ts` (added `private, no-store` + query-length/rate-limit guard on `/classics/works/:slug/search`)
- `app/classics/search/page.tsx`, `app/classics/categories/[slug]/page.tsx`, `app/classics/editorial-pages.css`
- `components/classics/ClassicalHomeFooter.tsx`, `components/classics/ClassicalHeader.tsx`
- `components/classics/ferdowsi/{story-card,character-card,character-badge,character-mini-card,story-hero,story-ending-navigation,story-rich-text,lineage-explorer}.tsx`
- `lib/classics/ferdowsi/{archive-search,story-character-links,live-summary}.ts`

---

## 5. Verification Results

- **TypeScript (`npm run typecheck`)**: Passed with 0 errors.
- **ESLint (all Phase 7 modified/created files)**: Passed with 0 errors and 0 warnings.
- **Classics Unit & Security Tests** (`catalog.test.ts`, `directory.test.ts`, `search.test.ts`, `capabilities.test.ts`, `lib/classics/text/security.test.ts`, `text.test.ts`, `lib/classics/security.test.ts`): **30/30 passed**.
- **Production Build (`npm run build`)**: Passed cleanly (Next.js 16.4.5 Turbopack), registering all canonical `/classics/works/shahnameh/*` routes.
- **Security & Publication-State Protection**:
  - `/classics/works/shahnameh/read` verified returning **HTTP 404** for anonymous visitors; `متن اصلی` is absent from public navigation, public work hub actions, public work search filters, and sitemap.
  - `/classics/works/:slug/search` guarded in `proxy.ts` with `private, no-store`, 200-char limit, and rate limiting.
  - No database migrations, no text re-imports, and no production data modifications occurred.
- **Browser User Journeys (`http://localhost:3099`)**:
  - Ferdowsi profile (`/classics/authors/ferdowsi`) → single canonical CTA to `/classics/works/shahnameh` (**PASS**).
  - Unified Shahnameh hub (`/classics/works/shahnameh`) in light & dark mode + Featured Stories & Featured Characters (**PASS**).
  - Stories listing & individual story detail (`/classics/works/shahnameh/stories` → `/stories/[slug]`) (**PASS**).
  - Characters listing (`/classics/works/shahnameh/characters`) (**PASS**).
  - Genealogies (`/classics/works/shahnameh/lineage`), Dynasties (`/dynasties`), Sources (`/sources`) (**PASS**).
  - Work-specific search (`/classics/works/shahnameh/search?q=کیومرث`) with single clear button and canonical result links (**PASS**).
  - Responsive zero-overflow verified at `1440px`, `1280px`, `1024px`, `768px`, `390px`, and `360px` (**PASS**).
  - Legacy redirects (`/classics/ferdowsi`, `/stories`, `/characters`, `/lineage`, `/search?q=...`) and 404 on missing legacy story slug (**PASS**).

### Screenshots Captured
Saved under `C:/Users/amirhosein/.gemini/antigravity/brain/44df2591-0b15-40f9-8f73-b5906cd0851e/browser_sandbox/screenshots/`:
- `step_6_shot_1_p7-ferdowsi-profile-1440.png` — Ferdowsi author profile
- `step_10_shot_1_p7-shahnameh-hub-light.png` — Unified Shahnameh hub (light mode)
- `step_12_shot_1_p7-shahnameh-hub-dark.png` — Unified Shahnameh hub (dark mode)
- `step_14_shot_1_p7-shahnameh-stories.png` — Shahnameh stories directory
- `step_60_shot_1_p7-story-detail-fixed.png` — Individual story detail inside unified work shell
- `step_20_shot_1_p7-shahnameh-characters.png` — Shahnameh characters directory
- `step_64_shot_1_p7-lineage-fixed.png` — Genealogies page inside unified work shell
- `step_24_shot_1_p7-shahnameh-dynasties.png` — Dynasties & periods page
- `step_24_shot_2_p7-shahnameh-sources.png` — Editions & sources page
- `step_66_shot_1_p7-search-fixed.png` — Work-specific search results
- `step_30_shot_2_p7-shahnameh-mobile.png` — Mobile work navigation (`390×844`)

---

## 6. Remaining Limitations

- **Isolated local PostgreSQL cluster (`127.0.0.1:15439`)**: Was offline during this session, so the read-only live row-count verification (`919` sections, `49,611` blocks, `49,609` couplets, `99,220` hemistichs) and authorized dev-preview reader screenshot could not be re-executed against the stopped cluster; no database state or text records were modified.
- **Seeded fallback upload media**: In offline/fallback mode without object storage or uploaded files in `public/uploads/classics/ferdowsi/`, legacy uploaded story/character image URLs (`/classics/ferdowsi/uploads/*`) return 404 as expected in a local environment without those media files.
- **Visual refinement of preserved inner encyclopedia views**: Per Phase 7 scope, inner story/character/lineage components (`StoriesArchive`, `CharactersArchive`, `LineageSection`, detail tabs) were intentionally preserved and integrated into `LiteraryWorkShell` without rebuilding their internal UI.

---

## 7. UX Architecture Correction — Direct Entry to ShahnamehSaraa

Following the updated product decision (**Click Shahnameh → Enter ShahnamehSaraa; no intermediate landing page**):

- `/classics/works/shahnameh` renders the integrated **شاهنامه‌سرا (ShahnamehSaraa)** experience directly in the approved contemporary ivory-and-teal classical design system (`شاهنامه‌سرا — شاهنامهٔ فردوسی | قفسه کهن`), including work introduction, publication-gated original text, table of contents (`فهرست مطالب و ساختار شاهنامه`), stories, characters, genealogies, kings & dynasties, work-specific search, editions & sources, and related epic works.
- Updated all primary entry CTAs to **«ورود به شاهنامه‌سرا»** linking directly to `/classics/works/shahnameh` (homepage featured banner, epic-and-mythology featured banner, Ferdowsi author profile, header/footer links), and removed the redundant secondary box on `/classics/categories/epic-mythology`.
- Confirmed single-hop `308` redirect from `/classics/ferdowsi` → `/classics/works/shahnameh` with zero redirect chains and zero exposure of unpublished draft text.

