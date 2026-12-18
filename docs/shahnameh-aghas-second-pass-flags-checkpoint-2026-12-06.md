# Shahnameh Aghaz sh1–sh12 — second pass of open flags

Date: 2026-12-06 (Asia/Tehran)  
Scope: only remaining verse-level and section-level review flags in `shahname/aghaz/sh1`–`sh12`.  
Edition: `shahnameh-ganjoor-d275703c5b53`.  
Database: Local `qafaseh` at `127.0.0.1:5432`; all content remains Draft.

## Result

- Re-read all 35 live verse flags and all 11 active section flags; `sh6` has no section flag.
- Resolved 4 verse flags whose notes asked a question not present in the existing, accurate translation: `sh1` verse 1, `sh9` verse 3, `sh10` verse 7, and `sh12` verse 19. Each resolution is recorded in that annotation's `editorialAudit`, including the prior metadata and reason. The meaning bodies were not changed.
- 31 verse flags remain open and 11 section flags remain open. No open flag was cleared just to reach zero.
- Removed non-specific home-page citations from 15 flagged annotations. Each flagged annotation now cites only the exact Ganjoor page for its section as evidence of the displayed source text. Where a broader link was removed, the note explicitly says that this text page does not resolve textual variants or historical identities. No unverified source claim was retained.
- No original poem text, image, UI, or Production data was changed.

## Remaining verse flags

| Section path | Open verse numbers | Section flag |
|---|---|---|
| `shahname/aghaz/sh1` | 4, 7 | Open: reading/meaning of *bar-shodeh-peykar*, *goharan*, and the pronoun in verse 7 |
| `shahname/aghaz/sh2` | 6, 16 | Open: syntax/reading of verse 6 and addressee/scope of verse 16 |
| `shahname/aghaz/sh3` | 18 | Open: meaning and textual attribution/variant |
| `shahname/aghaz/sh4` | 5, 6, 7, 15 | Open: reference, *do giti*, *nokhostin fetret*, and verse 15 |
| `shahname/aghaz/sh5` | 1, 5 | Open: ruby-sky image and addressee of the closing address |
| `shahname/aghaz/sh6` | — | Clear |
| `shahname/aghaz/sh7` | 5, 11, 15, 16, 21, 22 | Open: textual status, attribution, and interpretive mapping of religious imagery |
| `shahname/aghaz/sh8` | 2, 14 | Open: syntax of the tree image and meaning of *khvar bogzashtand* |
| `shahname/aghaz/sh9` | 5 | Open: *khu-ye bad* and historical claims about Daqiqi |
| `shahname/aghaz/sh10` | 1, 12 | Open: pronoun reference in the opening and exact scope of *name-ye pahlavi* |
| `shahname/aghaz/sh11` | 1, 11, 14 | Open: identity/kinship of the patron and historical referents |
| `shahname/aghaz/sh12` | 15, 21, 37, 40, 42, 43 | Open: historical identities and the readings of verses 21 and 37 |

## Checks

Read-only post-change QC passed:

- 12 sections; 225 original blocks; 225 Draft meanings; all 225 remain Draft.
- 31 open verse flags; 11 open section flags.
- No empty Draft meanings; each open flag has one exact section-text source and a review reason.
- All 35 annotations touched in the second pass have a recorded second-pass audit entry, including the four resolutions; the four cleared flags have explicit resolution audit records.
- Only annotation metadata and the `editorialDraft` review notes for `sh1`, `sh9`, and `sh10` were updated. Section reasons were narrowed to the genuinely unresolved questions after the four resolutions.

## Evidence considered

- Ganjoor's exact section pages were used to verify the text and neighboring context: [sh1](https://ganjoor.net/ferdousi/shahname/aghaz/sh1), [sh2](https://ganjoor.net/ferdousi/shahname/aghaz/sh2), [sh7](https://ganjoor.net/ferdousi/shahname/aghaz/sh7), plus each corresponding section page in the remaining paths.
- For the attribution and textual-status questions in `sh7`, the poem page confirms the sequence of claims but does not establish the historical attribution or manuscript status; those flags remain open. A general search result about a Moscow critical edition likewise does not identify apparatus evidence for these exact verses, so it was not added as if it resolved them.
- General institutional home pages and unspecific Wikisource/Abadis pages previously attached as if they documented particular interpretations were not adequate evidence for those claims and were removed. Exact external scholarly witnesses are still needed for the open source-critical and historical questions.

## Audit helpers

- `.local-upload-metadata/classics-text/apply-intro-flag-second-pass.cjs`
- `.local-upload-metadata/classics-text/qc-intro-flags-second-pass.cjs`
- `.local-upload-metadata/classics-text/list-intro-flags-compact.cjs`

