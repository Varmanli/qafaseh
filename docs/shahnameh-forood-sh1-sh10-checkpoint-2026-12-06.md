# Checkpoint: Forood sh1–sh10

- Edition: `shahnameh-ganjoor-d275703c5b53`
- Database target: Local `qafaseh` at `127.0.0.1:5432`; transaction validated Draft writes only.
- Scope: global orders 200–209, `shahname/forood/sh1` through `shahname/forood/sh10`.
- QC pass timestamp: `2026-12-05T22:48:29.115Z` (database host UTC; client date 2026-12-06 Asia/Tehran).
- Total: 326 couplets / original text blocks; 326 nonempty meaning drafts. Every section has `allVersesCovered=true`; meaning, glossary/notes, narrative and summary review markers recorded. All ten sections remain Draft.
- Original poem preserved: no original block or hemistich was updated; the three touched source rows were reread after commit.

| Path | Order | Couplets | Draft meanings | Open verse flags | Section flag | QC |
|---|---:|---:|---:|---:|---|---|
| `shahname/forood/sh1` | 200 | 9 | 9 | 0 | false | pass |
| `shahname/forood/sh2` | 201 | 35 | 35 | 0 | false | pass |
| `shahname/forood/sh3` | 202 | 27 | 27 | 0 | false | pass |
| `shahname/forood/sh4` | 203 | 51 | 51 | 0 | false | pass |
| `shahname/forood/sh5` | 204 | 32 | 32 | 0 | false | pass |
| `shahname/forood/sh6` | 205 | 87 | 87 | 1 | true | pass |
| `shahname/forood/sh7` | 206 | 11 | 11 | 0 | false | pass |
| `shahname/forood/sh8` | 207 | 37 | 37 | 0 | false | pass |
| `shahname/forood/sh9` | 208 | 21 | 21 | 0 | false | pass |
| `shahname/forood/sh10` | 209 | 16 | 16 | 0 | false | pass |

## Changes with history

1. `shahname/forood/sh5`, verse 27: removed an unsupported suggestion that the banner carried both leopard and boar imagery; the translation now identifies the leopard banner behind Rayuniz. IranLore's independent verse commentary supports that contextual reading: <https://iranlore.com/fa/story/186?view=verses>. The previous meaning, new meaning, reason and source are retained in annotation `editorialAudit`.
2. `shahname/forood/sh6`, verse 61: replaced the unsupported definitive gloss identifying `برزین` as the sacred fire Azar Borzin-Mehr with a cautious rendering; added a sourced note and an open human-review flag because the exact referent in this line remains unsettled. Dehkhoda records `برزین` as a proper name occurring independently and in compounds in the Shahnameh: <https://vajehyab.com/dehkhoda/%D8%A8%D8%B1%D8%B2%DB%8C%D9%86-2>. The checked Khaleghi-Motlagh PDF supplies the verse but no resolved explanation for this word in the accessible passage: <https://zozanage.com/download/pdf/shahnameh/khaleghi/Shahnameh-Khaleghi_Motlagh-jeld3-hiWord_ir.pdf>. Flag is intentionally retained pending a specialist's source collation.
3. `shahname/forood/sh9`, verse 17: narrowed the note about removing headwear from a broad historical claim to what this scene says, namely a mourning response after Zarsep's death.

For each edit, previous and next values, reason, source links and timestamp were appended to the annotation's `editorialAudit`. No existing glossary, notes, source metadata or identifiers were replaced.

## Verification

Read-only post-commit verification confirmed exact block/draft counts for all ten sections, zero empty meanings, Draft status, QC markers, one and only one open flag at sh6 verse 61, corresponding section flag, and unchanged original poem samples. The verification script is `.local-upload-metadata/classics-text/verify-forood-1-10-qc.cjs`; transactional writer is `.local-upload-metadata/classics-text/apply-forood-1-10-qc.cjs`.
