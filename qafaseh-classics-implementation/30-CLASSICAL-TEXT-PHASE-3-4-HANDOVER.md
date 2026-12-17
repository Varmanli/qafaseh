# Classical literary text — Phase 3 & 4 continuation handover

Verified on 2026-11-30 (Asia/Tehran). No production database was modified. No existing work was reset, reverted, or discarded. No new dependencies or additional literary works were imported.

## Recovered state and continuation checklist

| Requirement | Recovered classification | Result |
| --- | --- | --- |
| Classical catalog, artwork, author/work pages, encyclopedia integration | IMPLEMENTED BUT UNVERIFIED in the inherited working tree | Preserved; catalog/author/work/encyclopedia runtime routes checked |
| Reusable text schema and migration 0082 | PARTIALLY IMPLEMENTED | Existing schema/migration retained; migration applied and replay checked locally |
| Ganjoor acquisition and source verification | NOT STARTED in discovered artifacts | Pinned, downloaded, schema-validated, private snapshot retained |
| Import pipeline and original-text search | NOT STARTED | Implemented and verified |
| Reader and reading settings | NOT STARTED | Implemented and verified in a real browser |
| Complete Shahnameh draft import | NOT STARTED | Complete import and repeated idempotency checks passed |
| Public release of the transcription | BLOCKED | Modern transcription/edition rights remain unresolved; draft stays private |

The original working tree contained extensive uncommitted Phase 1/2 catalog work plus `db/classics.ts`, `drizzle/0082_classics_text_infrastructure.sql`, and its journal entry. There was no discovered literary importer or reading route. Historical reports describe earlier encyclopedia integration phases, not a completed original-text importer.

The existing local PostgreSQL cluster was offline after an unclean shutdown. Normal recovery completed without resetting its data directory or removing WAL. Before migration, the target had the established literary-world/work and encyclopedia tables, an empty existing Drizzle ledger, and no edition/section/original-text tables. Therefore no committed or partially committed literary import was found. The restored baseline columns and Shahnameh work identity were inspected before applying 0082. Only 0082 was added to the existing ledger; earlier history was not fabricated.

## Implementation

New source and storage modules:

- `lib/classics/text/source.ts`: reusable validated poetry/prose source model, hierarchy/identity validation, SHA-256 reports.
- `lib/classics/text/ganjoor.ts`: version-4 manifest/category/poem adapter; ordered verse parsing and cautious hemistich pairing.
- `lib/classics/text/importer.ts`: transactional batches, stable composite source identities, advisory lock, revision protection, resumable missing-row reconciliation, exact field validation, independently reconstructed database checksum.
- `lib/classics/text/normalize.ts`: NFKC, Arabic/Persian yeh/kaf equivalence, diacritic/tatweel removal, and compact whitespace/ZWNJ search keys. Original text is untouched.
- `lib/classics/text/store.ts`: parameterized PostgreSQL queries, indexed substring search, publication filtering, bounded pagination, section URLs.
- `lib/classics/text/preview.ts`: authenticated-admin preview restricted to development mode, an explicit flag, and the dedicated local database.

New interfaces:

- `/classics/works/[slug]/read/[[...section]]`: hierarchical contents, poetry/prose blocks, stable verse anchors, previous/next sections, source footer, loading and error boundaries. At most 200 text blocks are rendered per page; one extra row detects continuation.
- `/classics/works/[slug]/text-search`: original text only, 20 results per page, links to the correct reader page and verse. Native anchor navigation ensures browser fragment targeting/highlighting.
- `OriginalReader.tsx`: local font-size, spacing, width, number-visibility and system/light/dark/paper settings.
- `OriginalContents.tsx` and `ReadingContentsDrawer.tsx`: nested expandable contents, current-section highlighting, responsive modal drawer with Escape/focus support.
- Extended `app/classics/classical.css` and the existing work-detail page. Published editions expose database-derived counts and reader/contents/search/source links. Draft editions expose no text counts or publication links. Existing stories, characters and genealogy links remain intact.

Scripts: `classics-acquire.ts`, `classics-text.ts`, `classics-text-verify.ts`, `classics-text-browser.cjs`, `classics-text-production-check.cjs`. Updated the existing migration-test expectation to include inherited migration 0082. Added `lib/classics/text/text.test.ts`.

## Database and preservation

Target: `127.0.0.1:15439/qafaseh_classics_integration`, verified using the server's database/address/port query. The mutation CLI reads `.env.classics.local` directly and rejects any other target, regardless of inherited production environment variables.

Migration: reused `0082_classics_text_infrastructure`; additive columns/tables and pg_trgm indexes. Existing Drizzle journal and ledger are used. Replay recognized the recorded hash and skipped DDL.

Before/after encyclopedia fingerprints matched on both migration runs:

| Table | Records | MD5 of ordered JSON records |
| --- | ---: | --- |
| characters | 15 | a8c41fa90cf5d8360f300a6c623dad10 |
| stories | 3 | a2b4444cf6934d36d4742730b89ce319 |
| verses | 0 | d751713988987e9331980363e24189ce |
| lineages | 4 | 96552bf00fa9694be71251da5184081c |

## Source, edition, and rights

- Dataset: [Ganjoor public static export](https://github.com/ganjoor/ganjoor-data), commit `d275703c5b535a39ccc5e62718d5b560ad3d7ad4`.
- Manifest schema: 4; generated `2026-11-29T11:25:46.5900281Z`.
- Ferdowsi: poet 4, `/ferdousi`. Shahnameh root: category 33, parent category 32.
- Original source: [Ganjoor Shahnameh](https://ganjoor.net/ferdousi/shahname); the downloaded poem metadata names Wikidorj as upstream. Per-section source links and names are stored.
- Verse identity in this export is poem ID plus VOrder; it does not expose a separate numeric verse ID. Both VOrder and original position are preserved, and pairs retain both component orders. Source arrays are not silently sorted or repaired.
- Edition/editor/publisher/year and redistribution license: not established by inspected metadata; no speculative bibliographic values were filled in.
- [Ganjoor's rights FAQ](https://ganjoor.net/faq?id=21) explicitly says free downloads do not establish copyright clearance. Medieval authorship and rights in a modern edited transcription are separate questions. No redistribution permission or legally sufficient attribution requirement has been established for this transcription.
- Provenance attribution is retained as Ganjoor / recorded upstream Wikidorj. This is provenance, not a claim that attribution alone permits redistribution.

The imported edition is `shahnameh-ganjoor-d275703c5b53`, **draft / unverified**. There was no publication command execution. Public readers/search require both work and edition publication plus verified edition state. Reader/search metadata are noindex, and no text routes were added to sitemaps. Private raw files and screenshots remain in ignored `.local-upload-metadata`, excluded from deployment traces by the existing build privacy workflow.

## Actual source-to-database results

| Measure | Verified result |
| --- | ---: |
| Source categories | 62 |
| Source poem sections | 857 |
| Total source / imported sections | 919 / 919 |
| Raw source verse/hemistich records | 99,220 |
| Source assembled / imported text blocks | 49,611 / 49,611 |
| Complete couplets | 49,609 |
| Unpaired individual hemistich blocks | 2 |
| Total individual hemistichs, including paired ones | 99,220 |
| Missing / duplicate / empty records | 0 / 0 / 0 |
| Incorrect stored ordering / invalid hierarchy relationships | 0 / 0 |

Source canonical-section SHA-256 and independently reconstructed database SHA-256 both equal:

`a666ea69491bde796a47f83ef1e6ea07afd08616bca564cf4b72583c65eda237`

Full imports were executed repeatedly, including twice with the final normalization behavior. Counts stayed constant and exact source fields matched. Normalized keys may be refreshed on conflict; original text is never overwritten. A new source revision requires a new edition identity, and published editions cannot be overwritten.

Source-quality exception: poem 87977 (`shahname/forood/sh23`), VOrder 185 and 186, has adjacent Right/Left records with differing CoupletIndex values. Both original records are retained individually; no missing text or invented pairing is claimed. These two records explain the distinction between complete couplets and total hemistichs.

## Verification and evidence

- Full `npm test`: **425 tests; 407 passed, 18 skipped, 0 failed**. The original run's sole migration-expectation failure was fixed, the migration tests passed independently, and the full suite was rerun successfully. Skipped database suites were not converted into claimed passes.
- Final focused parser/normalization/migration tests: **36 passed, 0 skipped, 0 failed**.
- `npm run typecheck`: passed; production build TypeScript also passed.
- Targeted ESLint on the new text modules, importer/scripts, and reader controls: passed.
- Transactional PostgreSQL verification: idempotency, original-text preservation, Persian search variants, 205-record pagination, draft/unverified visibility, verified publication visibility, published/revision overwrite rejection, corruption detection, and rollback all passed. Test fixtures were rolled back and left no imported test edition.
- Production `next build`: passed after retry; all 176 static pages generated. Existing broad local-upload tracing warning remains. Initial build also emitted a Next.js security advisory recommending an upgrade; retry success does not resolve that advisory. No dependency upgrade was folded into this feature task.
- Existing postbuild privacy pruning was run.
- Built production server on local port 3103: `/classics`, author Ferdowsi, work Shahnameh and the existing encyclopedia returned 200. Draft reading/search content remained absent and noindex; setting the preview flag in production did not bypass the restriction. The classics sitemap contained no reader/search entries. The temporary production server was stopped after these checks.
- Headless Microsoft Edge: all five widths (1440, 1280, 1024, 390, 360) passed RTL, no horizontal overflow, expected pairing columns, original hemistich equality, and bounded block count. Drawer, settings persistence, three explicit themes, navigation, attribution, search, direct verse targeting, and contents passed. No browser page errors were recorded.
- Desktop, mobile, search and paper-settings screenshots were visually inspected.
- Next.js streaming note: denied reader requests can return HTTP 200 after the loading boundary starts, followed by notFound/noindex. Browser checks verified absence of source text and reader markup rather than treating HTTP status alone as proof. Search denial returned 404.

Private evidence paths relative to the repository:

- `.local-upload-metadata/classics-text-unit-tests-final.log`
- `.local-upload-metadata/classics-text-focused-tests.log`
- `.local-upload-metadata/classics-text-build-final.log`
- `.local-upload-metadata/classics-text-production-check.json`
- `.local-upload-metadata/classics-text/import-*.json` (successful committed validation reports)
- `.local-upload-metadata/classics-text/d275703c5b535a39ccc5e62718d5b560ad3d7ad4/{manifest.json,source.json,validation.json}` and cached raw files
- `.local-upload-metadata/classics-text/qa/browser-report.json`
- `.local-upload-metadata/classics-text/qa/`: `work-detail.png`, `reader-{1440,1280,1024,390,360}.png`, `mobile-contents.png`, `contents-desktop.png`, `settings-{paper,dark,light}.png`, `original-search.png`, `edition-source.png`.

## Local continuation commands

```powershell
npx tsx scripts/classics-acquire.ts
npx tsx scripts/classics-text.ts inspect
npx tsx scripts/classics-text.ts dry-run .local-upload-metadata/classics-text/d275703c5b535a39ccc5e62718d5b560ad3d7ad4/source.json
npx tsx scripts/classics-text.ts migrate --existing-baseline
npx tsx scripts/classics-text.ts import .local-upload-metadata/classics-text/d275703c5b535a39ccc5e62718d5b560ad3d7ad4/source.json
npx tsx scripts/classics-text-verify.ts
$env:CLASSICS_TEXT_PREVIEW='true'
node scripts/classics-dev.mjs
```

An authenticated local admin can preview `/classics/works/shahnameh/read/shahname/aghaz/sh1?preview=shahnameh-ganjoor-d275703c5b53`. Anonymous users cannot. Production mode cannot enable this preview even if the flag is set.

Only after independent rights review, supply a documented license in a separate validated source manifest and use `npx tsx scripts/classics-text.ts publish <source.json> <https-rights-evidence-url> --confirm-rights`. This development-only command revalidates source/database integrity before publishing. It has not been executed for the Ganjoor edition. Production release remains a separate operation.

Remaining limits: unresolved transcription/edition redistribution rights; two preserved source pairing anomalies; 18 skipped unrelated database suites; the observed Next.js security upgrade advisory. No public release or production migration was attempted.
