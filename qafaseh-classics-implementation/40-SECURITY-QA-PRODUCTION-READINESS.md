# Phase 5 — Security, QA and production readiness

Verified 2026-12-01, Asia/Tehran. **READY WITH DOCUMENTED LIMITATIONS**.

## Executive summary

The application candidate has passed security hardening and local regression checks. All 18 previously skipped database suites executed. The final library run passed **477 tests, zero failures, zero skips** under patched Node.js 22.23.5; the separate importer integration suite passed all **16 tests**. TypeScript, project ESLint (zero errors), the production build and production-mode runtime checks passed. Root, production-only and nested extractor npm audits report zero advisories.

The imported Shahnameh remains **draft / unverified**. A read-only comparison still matches the previous counts and SHA-256. No actual literary source text was altered or re-imported. No production database was accessed or modified, no remote push/deployment occurred, and no real edition was published. Rights research and publication were outside this phase.

Confirmed defects were remediated in dependencies, data-access publication checks, database ownership/hierarchy constraints, transaction connection reuse, search request guards, public error messages and deployment host verification. Docker/CI/runtime configuration was hardened. The project pins a maintained Node security release without replacing the system-wide Node installation; final local servers use the verified portable binary.

Remaining prerequisites are an actual Linux container build/smoke test, verified SSH host-key provisioning, target-host runtime/role configuration and real HTTPS ingress verification. Docker Desktop's daemon was unavailable. This report does not claim the application is completely secure or authorize deployment.

## Baseline and review scope

Preserved the existing dirty working tree, catalog UI, untracked reader/import files, artwork, migrations and reports. No reset, checkout replacement or discarded work was used. Baseline was 407 passing tests and 18 skipped database tests; Next.js 16.4.3, React/React DOM 19.2.8, and the primary local PostgreSQL cluster on port 15439.

Reviewed the prior handover, manifests/lockfiles, literary import/reader/search flows and callers, relevant encyclopedia stores/API gates, shared session/JWT/cookie/origin checks, proxy, pool configuration, Docker stages/entrypoint and CI/SSH deployment. Deep review focused on classical content and its cross-cutting dependencies, rather than claiming a line-by-line audit of every unrelated feature. All existing library tests and the separate integration suite were run.

## Security findings

No confirmed CRITICAL issue was found in the inspected scope. Dependency severities below are upstream classifications; no production exploit was demonstrated.

| ID / severity | Component / root cause | Actual impact | Remediation, regression and status |
| --- | --- | --- | --- |
| P5-001 HIGH | Vulnerable Zod/Undici plus moderate/low transitive packages | Upstream validation memory/availability and transport issues | Compatible targeted patches and npm audit fix without --force; both lockfiles updated. Clean audits and full regression. Resolved in candidate. |
| P5-002 MEDIUM | Next.js 16.4.3 is in seven affected ranges | Image optimization is enabled; several cache/Edge cases require features not found enabled | Minimum patched 16.4.5 and matching eslint-config-next; build, headers/cookie and RSC tests. Resolved. |
| P5-003 MEDIUM | Text helpers relied on a caller's earlier Edition selection | An internal caller could obtain draft rows from a constructed object; no existing anonymous HTTP exploit was found | Every contents/text/search query now rechecks publication. Authorized development preview receives a request-local object capability. Direct-helper/state-change tests pass. Resolved. |
| P5-004 MEDIUM | Individual FKs did not establish edition/work ownership or prevent parent cycles | Maintenance/import mistakes could store cross-edition relationships or cycles | Additive 0083 composite FKs, same-edition parent FK, text-shape constraint and serialized/deferred cycle checks. Valid-other-work, cross-edition parent and cycle tests pass. Tested on copies; pending deployment migration. |
| P5-005 MEDIUM | Slug lookup opened a global-pool connection inside a transaction | Four concurrent imports occupied the four-slot pool and waited for another connection | Shared helper accepts the existing transaction executor; all three transactional callers updated. Existing four-import regression passes with unchanged pool/timeouts. Resolved. |
| P5-006 MEDIUM | CI disabled SSH host verification and trusted a live key scan | A network impersonation could compromise the privileged deployment connection | Require a preverified SERVER_KNOWN_HOSTS secret and strict SSH/SCP/rsync checking. Syntax/YAML checked. Code fixed; operator must provide the secret. |
| P5-007 LOW | Administrative classics handlers returned unexpected error.message | Driver/storage details could reach an authenticated caller on failure | Shared safe Persian messages; controlled RequestError messages retained; bounded code-only logging. Disclosure regression passes. Resolved. |
| P5-008 LOW | Search lacked route-specific throttling and helper-level limits | Repeated substring/deep-page requests could consume a small pool after publication | Existing limiter reused; 200-character input, page-500 cap, bounded rows, escaped LIKE, 400/429/Retry-After checks and private/no-store. Resolved with per-process limit below. |
| P5-009 LOW | Loading boundary started a response before access rejection | Ordinary HTML denial could become a soft 404 | Access now resolves before the retained in-page Suspense/loading component; HTML 404 verified. RSC prefetch protocol envelopes remain distinct. |
| P5-010 LOW | A rotated encyclopedia card decoration extended outside the section | Two-pixel horizontal overflow at 1280px | Containing section clips horizontal decoration; 35 page/width checks pass. No redesign. |
| P5-011 INFORMATIONAL | Two integration fixtures lacked current role/ownership fields | Strict validation correctly rejected otherwise incomplete fixtures | Supply canonical roles and prepared-media ownership metadata; retain all assertions and security guards. All 16 integration cases pass. |
| P5-012 HIGH, upstream runtime | Node.js 22.20.0 predates maintained security updates | Runtime advisories are outside npm audit; direct HTTP2/TLS-server cases depend on deployment configuration | Vendor-checksummed 22.23.5 portable runtime; package engine, .nvmrc, CI and digest-pinned Docker base; startup/remote guard rejects older Node before migration/stopping the working release. Final checks/local servers use patched Node. Global/remote installations unchanged. |

Additional changes: startup validates a strong JWT secret, app origin and DB URL. Optional MIGRATION_DATABASE_URL must target the same host/port/database; Docker uses it for guarded backup/migration only and removes it before starting the app. The runtime was tested with a non-superuser role that cannot create roles/databases. CI uses npm ci, verification gates and mode-600 environment files. Audit/artifact directories are excluded from Docker context.

## Authentication, publication and input safety

The existing authentication system is retained: bounded HS256 JWT validation, expiry checking, database-loaded users/roles and session_version, and shared server admin gates. Production cookies use __Host-token, HttpOnly, Secure, SameSite=Lax and path=/. Password/reset/linking ownership and session-revocation tests pass. Logout clears the cookie; ordinary logout does not globally revoke an already stolen stateless token before its lifetime/session-version changes.

Anonymous protected classics API requests returned 401, ordinary users 403 and authorized admin reads 200. Cross-origin mutation requests were rejected before persistence. Local import/publication tools are operator commands, not public server actions; no second authentication system was added.

Development preview requires an existing authenticated admin, explicit flag, development mode and the exact primary local development target. Wrong work slugs, forged IDs and duplicate/array preview parameters were denied. Each text-query helper checks current work publication, edition publication and verification. Section reads are edition-scoped; 0083 enforces database ownership too. A copied object does not inherit private preview capability.

Production ignores the preview flag. Anonymous, ordinary-user and admin requests to the actual draft were denied, including RSC/prefetch variants; no text or reader markup was present. An admin preview followed by an anonymous request to the same development URL did not share content. Public work/catalog/global search, sitemap, metadata and static output contain no imported draft text. Reader/search routes are no-store and absent from sitemaps. No literary RSS/download/server-action endpoint exposes the dataset. Robots directives are defense in depth, not authorization.

Normal denied HTML returns 404. RSC prefetch can return HTTP 200 with a text/x-component protocol envelope; checks assert absent text/reader markup and private/no-store rather than treating that protocol status as an authorization success.

Imported text is rendered as React text. A production fixture containing script/image/onerror markup rendered literally, created no injected elements and executed no script. Existing encyclopedia HTML remains sanitized during normalization/read; sanitizer tests pass. JSON-LD escapes '<'. Source URLs reject executable schemes and embedded credentials. IDs, paths, hierarchy depth and source file size are bounded. Malformed JSON and oversized requests are rejected; search normalizes Persian variants without rewriting originals.

## Database verification

The primary development target, 127.0.0.1:15439/qafaseh_classics_integration, was read only. Destructive tests used a **separate PostgreSQL 17.4 cluster on 127.0.0.1:15440**, initialized inside ignored private storage. A baseline pg_dump was restored into dedicated regression, security, performance, magazine and import databases; production QA used another disposable copy. Test-only trust authentication must never be copied into production.

The guarded runner checks loopback, port and an explicit database allowlist. Integration tests also check actual server address/port/database before TRUNCATE and reject URL host overrides. Existing fixture cleanup/rollback assertions remain. The first expanded run's sole options-test failure came from an inherited EMAIL_DEV_MODE test-runner flag; the runner stopped supplying that override, without altering the assertion.

0083 was applied through the existing Drizzle journal/ledger and replayed on all five initial copies. No parallel migration system was added. Composite ownership, same-edition parent, cycle and text-shape constraints preserve valid rows. The primary development and production applied histories were left unchanged; 0083 remains a deployment migration. The historical classics-text migrate helper bootstraps 0082; subsequent migrations use the normal Drizzle workflow.

Read-only primary verification still reports 919 sections, 49,611 blocks, 49,609 complete couplets, 99,220 individual hemistichs, zero missing/duplicate/empty/misordered/invalid hierarchy records and two unchanged pairing anomalies. Status is draft/unverified. Source and reconstructed database SHA-256 both equal:

`a666ea69491bde796a47f83ef1e6ea07afd08616bca564cf4b72583c65eda237`

The new verify command checks edition metadata, exact original text, normalized keys, IDs, references, ordering and hierarchy without re-importing or refreshing the primary draft. The only published QA edition is synthetic prose in the disposable runtime DB; the copied actual Shahnameh edition remains draft there too. Import/rollback/uniqueness/media-compensation tests pass. A valid-but-wrong work, another edition's parent and a cycle are rejected by the new constraints.

## Dependency audit

Initial root audit: **13 affected packages: 2 high, 9 moderate, 2 low**. Advisory and package counts differ. Compatible npm audit fix was used without --force after targeted direct upgrades. No unrelated major version upgrade or new application dependency was introduced. The independent extractor lockfile was patched too. npm ls reports six lockfile-declared optional WASM support packages as extraneous on this Windows/npm installation even after prune; this output is recorded rather than claimed as a clean all-package listing. The required-dependency listing omits optional platform packages and is recorded separately. npm ci --include=dev succeeded; the final lockfile-only consistency operation under patched Node succeeded.

| Package | Before | After |
| --- | --- | --- |
| `next` | 16.4.3 | 16.4.5 |
| `eslint-config-next` | 16.4.3 | 16.4.5 |
| `react` | 19.2.8 | 19.2.8 |
| `react-dom` | 19.2.8 | 19.2.8 |
| `zod` | 4.1.8 | 4.6.6 |
| `nodemailer` | 10.1.1 | 10.1.4 |
| `undici` | 7.30.0 | 7.30.2 |
| `fast-xml-parser` | 5.7.3 | removed from installed graph |
| `@aws-sdk/xml-builder` | 3.972.30 | 3.972.43 |
| `typescript-eslint` | 8.68.0 | 8.74.0 |
| `@typescript-eslint/typescript-estree` | 8.68.0 | 8.74.0 |
| `jsonwebtoken` | 9.0.2 | 9.0.2 |
| `pg` | 8.16.3 | 8.16.3 |
| `sharp` | 0.35.5 | 0.35.5 |
| `isomorphic-dompurify` | 3.18.0 | 3.18.0 |
| `jsdom` | 29.1.1 | 29.1.1 |

The updated AWS XML builder no longer brings vulnerable fast-xml-parser into the installed graph. Root, production-only and extractor audits are clean. React, JWT, PostgreSQL, image and sanitizer packages without an applicable advisory were retained.

Authoritative Next sources: [maintainer announcement](https://nextjs.org/blog/november-2026-security-release), [cache advisory](https://github.com/vercel/next.js/security/advisories/GHSA-mfr8-8qww-v76h), [cookie advisory](https://github.com/vercel/next.js/security/advisories/GHSA-f3mh-rxg3-f5g2). The inspected 16.x affected ranges end at 16.4.4; 16.4.5 is the verified minimum patch.

The cache/root-param/binary-argument/fallback-shell cases require Cache Components or use-cache patterns not found enabled here. Edge cookie disclosure requires Edge handlers setting cookies; the inspected handlers use Node. No matching literary response-forwarding endpoint was found. Image optimization is enabled, making the SVG fix relevant. These applicability observations were not used to leave affected packages installed.

| Advisory | CVE | Upstream severity | Package |
| --- | --- | --- | --- |
| [GHSA-474x-hrwr-fgx4](https://github.com/advisories/GHSA-474x-hrwr-fgx4) | CVE-2026-126066 | low | fast-xml-parser |
| [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | CVE-2026-118764 | medium | minimatch |
| [GHSA-mfr8-8qww-v76h](https://github.com/advisories/GHSA-mfr8-8qww-v76h) | CVE-2026-119790 | medium | next |
| [GHSA-vc7v-qv4w-wrv8](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8) | CVE-2026-119351 | medium | next |
| [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2) | CVE-2026-119347 | medium | next |
| [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2) | CVE-2026-119346 | medium | next |
| [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385) | CVE-2026-119348 | medium | next |
| [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj) | CVE-2026-119349 | medium | next |
| [GHSA-vvgp-ww4w-46vf](https://github.com/advisories/GHSA-vvgp-ww4w-46vf) | CVE-2026-119350 | medium | next |
| [GHSA-8c8m-p3m8-cjg8](https://github.com/advisories/GHSA-8c8m-p3m8-cjg8) | not assigned in source | medium | nodemailer |
| [GHSA-m943-m63m-w62w](https://github.com/advisories/GHSA-m943-m63m-w62w) | not assigned in source | medium | nodemailer |
| [GHSA-85x2-q946-cp5h](https://github.com/advisories/GHSA-85x2-q946-cp5h) | not assigned in source | medium | nodemailer |
| [GHSA-4qv8-2p9j-2685](https://github.com/advisories/GHSA-4qv8-2p9j-2685) | CVE-2026-109924 | medium | undici |
| [GHSA-f72v-6w45-q472](https://github.com/advisories/GHSA-f72v-6w45-q472) | CVE-2026-109841 | medium | undici |
| [GHSA-xjj6-f33q-929c](https://github.com/advisories/GHSA-xjj6-f33q-929c) | CVE-2026-109869 | high | undici |
| [GHSA-4w7w-5xrc-9h26](https://github.com/advisories/GHSA-4w7w-5xrc-9h26) | CVE-2026-109829 | high | undici |
| [GHSA-2m5v-pch6-74hx](https://github.com/advisories/GHSA-2m5v-pch6-74hx) | CVE-2026-109383 | high | undici |
| [GHSA-qrxm-fqhp-jwvm](https://github.com/advisories/GHSA-qrxm-fqhp-jwvm) | CVE-2026-87018 | high | undici |
| [GHSA-9fm3-97px-rjf6](https://github.com/advisories/GHSA-9fm3-97px-rjf6) | CVE-2026-109932 | medium | undici |
| [GHSA-55wc-3pg8-jfw6](https://github.com/advisories/GHSA-55wc-3pg8-jfw6) | CVE-2026-87029 | medium | undici |
| [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | CVE-2023-54404 | high | zod |

Node sources: [official security release](https://nodejs.org/en/blog/vulnerability/november-2026-security-releases) and [release index](https://nodejs.org/dist/index.json). Node 22.23.5 was released on 2026-11-11. Patched 22.x issues include CVE-2026-123864/123865/123866/123872/123871/123877, whose applicability depends on TLS, HTTP2 or proxy-agent configuration. The project pins the patched release rather than assuming those configurations stay absent. The global/remote runtime was not changed.

Portable executable SHA-256: `247e9693d316da9857e44990e5e11709f596f18112251b8026ec6eed80bdf38a`, verified against vendor SHASUMS256.txt. Official Docker tag metadata for node:22.23.5-alpine was verified and its multi-platform digest pinned: `sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a`. Registry verification is not a Docker image-build test.

### The 18 original skipped tests

All skipped cases were caused by absent opt-in environment variables or a missing matching local server, not by removed assertions. All now pass using the guarded runner and isolated cluster. The shared execution command is `node scripts/classics-phase5-tests.cjs` under patched Node with the documented private test-env.json. No skipped case remains unexplained.

| Original test | File | Missing prerequisite | Final |
| --- | --- | --- | --- |
| password signup keeps phone unverified and preserves secure OTP flows | `lib/auth/phone-signup-db.test.ts` | `SECURITY_TEST_DATABASE_URL` | Passed |
| security transactions resist concurrent abuse | `lib/auth/security-db.test.ts` | `SECURITY_TEST_DATABASE_URL` | Passed |
| SMS OTP creates and links accounts safely under concurrent requests | `lib/auth/sms-otp-db.test.ts` | `SECURITY_TEST_DATABASE_URL` | Passed |
| category cover persistence, public counts and article navigation | `lib/blog/category-covers-db.test.ts` | `MAGAZINE_TEST_DATABASE_URL` | Passed |
| book loading preserves editions, privacy, ratings, likes and pagination | `lib/book/detail-service.test.ts` | `DATABASE_URL` | Passed |
| discovery author arrays preserve empty arrays, role filtering and order at 20k scale | `lib/book/discovery-array-db.test.ts` | `PERFORMANCE_TEST_DATABASE_URL` | Passed |
| new public catalog books participate without config edits | `lib/book/discovery-db.test.ts` | `DATABASE_URL` | Passed |
| indexed discovery covers 20,000 works without a pre-ranking cutoff | `lib/book/discovery-scale.test.ts` | `DATABASE_URL` | Passed |
| database-backed list workflow and imported paths | `lib/book/reading-lists-db.test.ts` | `DATABASE_URL` | Passed |
| indexed candidates preserve full-catalog recommendations | `lib/book/similar-books-service.test.ts` | `RUN_BOOK_DB_TESTS=1 + DATABASE_URL` | Passed |
| public search includes publishers and profile aggregates preserve private viewer semantics | `lib/cache/public-queries-db.test.ts` | `PERFORMANCE_TEST_DATABASE_URL` | Passed |
| public bibliography, roles, counts and ordering share distinct canonical books | `lib/reference/book-contributions.test.ts` | `DATABASE_URL` | Passed |
| content activity likes share storage, counts and state; cards render one reaction row | `lib/social/activity-likes.test.ts` | `DATABASE_URL` | Passed |
| like migration merges duplicates without losing reactions or timestamps | `lib/social/activity-likes.test.ts` | `DATABASE_URL` | Passed |
| comment API handles authentication, malformed bodies, retries, privacy and CRUD | `lib/social/comments-api.test.ts` | `COMMENTS_TEST_BASE_URL + DATABASE_URL + local server` | Passed |
| comment migration preserves publication threads, removes orphans and enforces cascades | `lib/social/comments-migration.test.ts` | `DATABASE_URL` | Passed |
| comments workflow: visibility, shared threads, retries, pagination, ownership and database integrity | `lib/social/comments.test.ts` | `DATABASE_URL` | Passed |
| following graph, feed visibility and stable pagination | `lib/social/social.test.ts` | `DATABASE_URL` | Passed |

## Performance

Final environment: patched Node 22.23.5, PostgreSQL 17.4 and local Windows. Production HTTP uses the built Next server on loopback with non-superuser phase5_app, a four-slot pool and a three-second QA statement timeout. Samples are sequential/bounded. These are not production capacity, concurrency or SLA claims.

Actual text helpers against the isolated full source, including visibility checks and real search-result page calculation: 20 samples each, first observed call, 19-call warm median and empirical P95 over 20 samples. First observed does not guarantee OS/cache-cold behavior.

| Helper | Rows | First ms | Warm median ms | Empirical P95 ms |
| --- | ---: | ---: | ---: | ---: |
| contents | 919 | 5.87 | 2.29 | 4.12 |
| reader | 201 | 1.44 | 0.69 | 0.80 |
| large_page | 201 | 1.33 | 0.86 | 1.20 |
| search | 21 | 50.24 | 25.89 | 29.95 |

EXPLAIN ANALYZE/BUFFERS JSON is retained. Reader pagination uses original_text_blocks_section_order_idx; source search uses original_text_blocks_normalized_trgm_idx. A contents scan over 919 rows is appropriately small. The largest source section has 602 blocks. The browser receives at most 200 blocks, not the whole text; production fixture pagination verifies 200 then 5.

Production HTTP, 20 samples per route. Fixture routes contain deterministic test prose, not public Shahnameh source. Warmup/build/test activity shared this host.

| Route | First ms | Warm median ms | Empirical P95 ms | Last HTML bytes |
| --- | ---: | ---: | ---: | ---: |
| `/classics` | 467.97 | 35.75 | 71.62 | 337,037 |
| `/classics/categories/epic-mythology` | 34.56 | 27.50 | 36.10 | 214,185 |
| `/classics/authors/ferdowsi` | 21.56 | 18.09 | 21.60 | 127,391 |
| `/classics/works/shahnameh` | 819.06 | 15.09 | 51.88 | 206,457 |
| `/classics/works/phase5-test-fixture/read/qa` | 39.54 | 16.59 | 23.55 | 187,143 |
| `/classics/works/phase5-test-fixture/read/qa?page=2` | 10.09 | 9.28 | 10.74 | 60,067 |
| `/classics/works/phase5-test-fixture/read` | 8.49 | 8.12 | 9.75 | 54,319 |
| `/classics/works/phase5-test-fixture/read/next` | 12.29 | 8.96 | 10.75 | 57,293 |
| `/classics/works/phase5-test-fixture/text-search?q=QAparagraph` | 13.15 | 9.58 | 11.15 | 62,924 |

Server working-set sample after checks: 252,956,672 bytes. This is not peak/soak memory. The after-check connection snapshot was [{'datname': 'phase5_runtime_test', 'connections': 2}]; it is not a peak connection measurement. Globally summed bundle chunks are not bytes downloaded by one page.

Before/after evidence: four-concurrent-import execution originally failed after roughly 5.36 seconds waiting for another connection; it now passes with the same four-slot pool. Encyclopedia scroll width at 1280px changed from 1282 to 1280. No controlled before/after HTTP latency study was performed, so none is claimed. Existing 20k-row query performance tests also pass.

### Build artifact size sample

These are on-disk totals, not per-route transferred or compressed bytes.

| Artifact | Files | Bytes |
| --- | ---: | ---: |
| clientJavaScript | 164 | 5,621,934 |
| serverJavaScript | 2,181 | 23,005,655 |
| standalone | 7,301 | 215,843,502 |

## Headers, secrets, caching and reliability

Observed production responses include CSP, HSTS (max-age=63072000, includeSubDomains, preload), nosniff, strict-origin-when-cross-origin, Permissions-Policy disabling camera/microphone/geolocation/interest-cohort, and frame denial. CSP restricts scripts to self plus the retained unsafe-inline bootstrap exception, object-src none, base-uri/form-action self and frame-ancestors none. Configured Arvan/Liara/IranKetab image origins and Google profile images are permitted; connection origins are limited to configured storage/IranKetab, and fonts are self/data. Only development permits unsafe-eval. A nonce-based CSP rewrite was deliberately avoided because it changes rendering policy; actual HTTPS ingress remains an operator check.

Secure cookie attributes and absence of x-middleware-set-cookie were verified on logout. Mutation checks reject cross-site origins/Fetch Metadata and do not trust arbitrary forwarded hosts in production. No permissive credentialed CORS policy was introduced. Search reuses the existing bounded **per-process** limiter: configure TRUSTED_CLIENT_IP_HEADER only where ingress overwrites it. Without that configuration callers share a conservative bucket. Global multi-instance throttling is not claimed.

Current-tree secret patterns and exact comparisons of server-only environment values against client chunks found no matches. Only .env.example is tracked. Raw sources, private PostgreSQL files, runtime logs and environment files remain ignored; standalone privacy verification confirms private directories absent. No real credential was printed or rotated. This is not a full Git-history or binary-document forensic scan.

Reliability checks cover invalid IDs/sections, unpublished state, no-match searches, literal metacharacters/Persian variants, bounded paging, corruption, rollback, pool contention and malformed imported markup. A separate production server pointed at an unavailable DB returned **500**, showed the Persian retry UI, and exposed no connection/driver details in the browser. The primary database was not stopped for that test. No monitoring service or paid dependency was added.

## Final regression and browser results

| Verification | Result |
| --- | --- |
| Full library suite on Node 22.23.5 | **477 passed, 0 failed, 0 skipped** (432 top-level + 45 nested tests) |
| Separate importer integration suite on Node 22.23.5 | **16 passed, 0 failed, 0 skipped** |
| Final source/guard focused tests | 10 passed, 0 failed, 0 skipped |
| Targeted composite ownership regression | Passed |
| TypeScript | Passed, including build type checking |
| Project ESLint | 0 errors, 4 preexisting warnings |
| Root / production / extractor dependency audits | 0 known advisories |
| Production build | Passed; 176 static pages |
| Build without a connectable DB | Passed with a build-only placeholder URL |
| Production runtime / role / header / abuse / outage checks | Passed on isolated databases |
| Browser | 5 reader widths + 35 catalog page/width cases; no page errors |

The baseline was 407 passed/18 skipped. Eighteen top-level cases are newly enabled, seven top-level regressions were added in this phase, and enabled DB suites expose 45 nested tests. Existing assertions were not removed. Lint warnings are three React Hook Form compiler compatibility notices and one unnecessary callback dependency; generated private artifacts are excluded, not application code. The existing broad local-upload tracing warning remains, with postbuild exclusion/privacy checks passing.

Real headless Edge checked 1440, 1280, 1024, 390 and 360px: RTL, overflow, exact hemistich order, typography, bounded text, three explicit themes/settings persistence, drawer, previous/next navigation, source attribution, search and direct verse links. The homepage, category, authors directory/profile, works directory/detail and encyclopedia passed all 35 page/width combinations. Actual desktop/mobile screenshots were visually inspected. Production synthetic prose also verified stored-XSS escaping, dialog focus containment/Escape and 200/5 pagination. This targeted keyboard/label QA is not a complete WCAG or assistive-technology certification.

Failed runs are retained in private evidence: inherited test email flag; incomplete integration fixtures; pool starvation; overflow; initial test assumptions about RSC prefetch status/hydration timing; and a launcher passing --env-file through Next's NODE_OPTIONS worker path. Final launchers pass environment variables directly. None of those failed runs is presented as a passing check. Deployment YAML parsed and shell syntax checks passed; actual Linux container build/health/volume permissions are unverified because the Docker daemon is unavailable.

## Deployment checklist

1. Provision **SERVER_KNOWN_HOSTS** from a verified channel. CI intentionally fails without it. Do not restore live scanning or StrictHostKeyChecking=no.
2. Install/use the verified Node **22.23.5** security release (or a verified newer 22.x patch) for CI, the deployer and PM2. See .nvmrc/package engines. Docker pins the official image digest. The staged remote validator runs before stopping the working release and rejects old runtimes. No global/remote Node installation was changed by this task.
3. Use lockfile installs, typecheck, lint, full tests on an isolated cluster, audits and production build. On a functioning Docker host, build and run the exact image, checking non-root operation, health, migration execution and backup/upload volume ownership before considering container readiness verified. The builder uses an unreachable build-only DB URL, not production credentials.
4. Preserve the current application image/release and a verified DB backup. Check intended target and applied migration history. Do not replay historical SQL over an unledgered restore. Existing guarded backup/preflight/repair procedures remain authoritative; no automatic destructive repair was added.
5. Give runtime DATABASE_URL a non-superuser DML role. If migration ownership is needed, supply MIGRATION_DATABASE_URL for the **same host/port/database**. Startup validates before migration and removes the migration secret before launching the app. Test-cluster trust authentication must not reach production.
6. Validate origin, strong JWT secret, storage and delivery-provider configuration. Persist uploads and ensure backup-directory permissions. Unset development/test flags in production, including CLASSICS_TEXT_PREVIEW. Configure trusted IP headers only at an ingress that overwrites them.
7. Apply additive 0082/0083 via the existing Drizzle deployment workflow after backup/preflight. Validate rows before constraints; stop on invalid relationships rather than deleting or reconstructing source records. Keep the actual Shahnameh edition draft/unverified. The new code tolerates an installation without text tables by withholding text availability.
8. Start the candidate through the established rollout. Check health, classical routes, admin 401/403/200, HTML draft 404, absent draft text in RSC/prefetch, private/no-store, sitemap exclusion, actual HTTPS headers, persistent assets and connection usage. Do not publish the draft.
9. CI passes secrets as process environment values to a file writer rather than interpolating them into shell commands, and packages environment files with mode 600 and strict SSH transport. The writer rejects embedded quotes/backslashes/newlines; use URL encoding for DB credentials and a single-line base64url/hex JWT secret. The remote script validates the staged runtime/config before stopping the old process and retains its failure rollback. No artifact was sent to a remote host during this task.

### Rollback

Restore the previous application image/standalone directory and restart its service/PM2 configuration. Leave additive text tables/columns and valid constraints in place when reverting application code; do not drop literary tables or falsify the journal. Existing code can continue using its prior tables. If DB restoration is necessary, restore a verified backup into a separate target and reconcile with the established guarded process; never truncate the current text as a substitute. Recheck draft state and exact checksum after recovery. Automatic remote rollback was syntax-reviewed, not executed against production.

## Evidence and reproduction

Private evidence root: `.local-upload-metadata/phase5/`, ignored by Git/Docker/standalone output.

- Baseline audits/advisories: `.local-upload-metadata/phase5-audit-before.json`, `.local-upload-metadata/phase5-advisories.json`.
- dependency-versions.json, audit-final.json, audit-production.json, audit-extractor.json, npm-ci.log, lockfile-final.log, secure-node/verification.json, docker-base-image.json.
- setup.cjs/migrate.cjs: separate-cluster restoration and normal Drizzle replay. test-env.json: local test configuration, never a production config.
- full-tests-secure-node.log, integration-secure-node.log, ownership-regression.log, security-final.log, lint-release.log.
- build-release-final.log (final), build-secure-node.log, build-no-database.log, runtime-production.json, runtime-secure-node.log, actual-query-performance.json (exact helper plans), installed-final.json/installed-required.json, ci-env-regression.json, database-outage.json, preview-cache-isolation.json.
- browser/browser-report.json and 13 real screenshots: work-detail, reader-{1440,1280,1024,390,360}, mobile-contents, contents-desktop, settings-{paper,dark,light}, original-search, edition-source.
- primary-integrity.log and the read-only `.local-upload-metadata/classics-text/verify-*.json` reports.

Run under Node 22.23.5. Start the existing private cluster if necessary, without resetting it:

```powershell
& 'C:/Program Files/PostgreSQL/17/bin/pg_ctl.exe' start -D '.local-upload-metadata/phase5/pgdata' -l '.local-upload-metadata/phase5/postgres.log' -o '-p 15440 -h 127.0.0.1'
node scripts/classics-phase5-tests.cjs
npx tsx scripts/classics-phase5-runtime.ts
npx tsx scripts/classics-text.ts verify .local-upload-metadata/classics-text/d275703c5b535a39ccc5e62718d5b560ad3d7ad4/source.json
```

The comments API suite needs the matching isolated development server on 3110. The integration file must use phase5_import_test on the isolated cluster, never the primary URL. Production QA uses a disposable runtime DB and terminates its temporary server. Source preview remains local/admin-only. No real SMS/email delivery or external credential rotation was performed.

## Final status

**READY WITH DOCUMENTED LIMITATIONS** as a verified application candidate. Remaining prerequisites: actual Linux image/container verification; verified SSH host key and target Node/role configuration; real HTTPS ingress checks. Retained limits: optional-platform npm listing warnings, per-process throttling, CSP bootstrap unsafe-inline exception, existing lint/tracing warnings and the stated audit scope. No unexplained skipped tests or known npm package advisories remain in the verified graph. The actual Shahnameh is still private and unpublished; publication remains outside this phase.
