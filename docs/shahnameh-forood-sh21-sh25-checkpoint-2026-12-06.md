# Checkpoint: Forood sh21–sh25

- Edition: `shahnameh-ganjoor-d275703c5b53`
- Local target: `qafaseh` at `127.0.0.1:5432`; changes were transactional, limited to Draft metadata/meanings.
- Live ordering checked before audit: orders 210–219 are Forood sh11–20 and not touched; orders 220–224 are exactly sh21–25. The live edition has no Forood sh26–30; sh25 is its last section.
- QC timestamp: `2026-12-05T22:58:23.157Z` UTC.
- Coverage: 375 couplet blocks plus two separately stored `hemistich` records in sh23 (377 source records total); 377 nonempty Draft annotations. All five sections remain Draft. No original poem text changed.
- Section QC includes comparison of all available source text, meaning, glossary, notes, sources, flags, narrative and summary. The two sh23 records have null original hemistich fields but nonempty paired Draft interpretations; both remain flagged for source/linkage review.

| Path | Order | Couplets | All source records | Drafts | Open flags | Section flag | QC |
|---|---:|---:|---:|---:|---:|---|---|
| `shahname/forood/sh21` | 220 | 34 | 34 | 34 | 0 | false | pass |
| `shahname/forood/sh22` | 221 | 122 | 122 | 122 | 0 | false | pass |
| `shahname/forood/sh23` | 222 | 114 | 116 | 116 | 2 | true | pass with source-text flags |
| `shahname/forood/sh24` | 223 | 61 | 61 | 61 | 1 | true | pass with attribution flag |
| `shahname/forood/sh25` | 224 | 44 | 44 | 44 | 0 | false | pass |

## Changes and review outcomes

- sh22, verse 87: resolved the apparent repeated death of Rayoniz. The Shahnameh has multiple people of this name: the prince killed in this battle is distinct from Toos's son-in-law killed by Forood earlier. The note and false flag were corrected; the old value and evidence are in `editorialAudit`. [Wikijoo's entry distinguishes three namesakes](https://wikijoo.ir/index.php?title=%D8%B1%DB%8C%D9%88%D9%86%DB%8C%D8%B2).
- sh22, verses 52 and 105: narrowed unsupported precise claims about the total number of Gudarz's descendants to the counts the adjacent verses actually state.
- sh23, verse 2: corrected a note that conflated the two same-named Rayoniz characters.
- sh23, verse 5: removed an unsupported assertion that heroes generally inscribed names on weapons; the note now describes only the verse.
- sh23, verses 93–94: the source database has two `hemistich` records with null original text, although Ganjoor presents the couplet as `بگفت این و برگشت و شد باز جای / دلش پر ز کین و سرش پر ز رای`. The Draft interpretations remain, and human review flags are preserved to address the missing source linkage without altering the poem.
- sh24, verse 47: corrected the annotation and narrative/summary that had claimed the Khaleghi-Motlagh text names Bijan. The examined Khaleghi text has `برادر`; Ganjoor's section title names Bijan. The verse itself does not name the actor, so its attribution flag remains open with the evidence and limitation documented. [Ganjoor section text and title](https://ganjoor.net/ferdousi/shahname/forood/sh24), [Khaleghi-Motlagh volume 3, relevant section](https://zozanage.com/download/pdf/shahnameh/khaleghi/Shahnameh-Khaleghi_Motlagh-jeld3-hiWord_ir.pdf).
- sh24, verses 58 and 60: narrowed broad historical/symbolic notes to what the verses describe.
- sh25, verse 24: removed “چراغانی” from the glossary; the phrase describes adorning the route for the returning champion.

Each change stores previous and next values, reason and source in annotation or section `editorialAudit`. Existing metadata and source links were merged rather than replaced.

## Verification

Read-only post-commit checks confirmed every section's couplet and source-record counts, all 377 nonempty annotations, Draft status, QC markers, section flags matching remaining annotation flags, the exact open-flag set (sh23 v93–94 and sh24 v47), and unchanged original text. Scripts: `.local-upload-metadata/classics-text/apply-forood-21-25-qc.cjs` and `.local-upload-metadata/classics-text/verify-forood-21-25-qc.cjs`.
