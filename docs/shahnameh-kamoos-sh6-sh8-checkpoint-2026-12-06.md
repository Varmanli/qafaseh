# Kamoos sh6–sh8 audit checkpoint

**Date:** 2026-12-06 (Asia/Tehran)  
**Scope:** `shahname/kamoos/sh6`–`sh8`, global orders 231–233  
**State:** Draft only; no Production or deployment changes.

## Coverage and QC

| Section | Order | Source couplets | Draft meanings | Empty meanings | Open verse flags | Section flag |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| sh6 | 231 | 103 | 103 | 0 | 0 | false |
| sh7 | 232 | 76 | 76 | 0 | 1 | true |
| sh8 | 233 | 43 | 43 | 0 | 1 | true |
| **Total** | | **222** | **222** | **0** | **2** | |

All source couplets, meanings, glossaries, notes, sources, review metadata, section narratives and summaries were read. The poems’ original text rows were not updated by the audit transaction. Each section remains Draft. Section quality-check metadata records complete coverage and the open-flag count.

## Necessary edits

- **sh6 v1:** narrowed an unsupported claim that “many editions” read *به افسون*. The note now distinguishes the Ganjoor reading *بافسوس* from the variant quoted under بازور in Dehkhoda. The poem text was preserved.
- **sh6 v8, v43, v83, v91, v100:** clarified the cold in *زمهریر*; removed an unsupported metallurgy gloss for *تیغ بنفش*; narrowed a historical-medical claim to what the verse depicts; corrected *خودکام* from praise to “self-willed/headstrong” based on Dehkhoda; and clarified that the messenger hopes to spur the king to send troops.
- **sh7 v28:** softened the reading of a difficult line and left a documented human-review flag because the wording and witnesses differ.
- **sh7 v29:** removed two competing interpretations and used a concise reading in context.
- **sh7 v56:** removed an unsupported universal claim about ancient battle standards.
- **sh8 v3, v6, v17, v27:** made the *غمی شد* gloss consistent with the note; replaced the anachronistic “national flag” description; removed an unsupported motive attributed to Tus; and removed the unsupported detail that wind-blown dust would hit attackers’ eyes.
- **sh8 v28:** removed the unsupported “dust and hardship” detail, recorded the conflicting interpretation, and left a human-review flag. The section narrative now reflects that the exact reading remains unresolved.
- **sh8 v29:** made explicit that the point is the difficulty of holding or staying on the rocky mountain once forage is blocked.

Every changed meaning or metadata field has an `editorialAudit` entry with its previous value, reason, and relevant sources. Section-level narrative change is also stored in history. No open flag was cleared to force a zero count.

## Open human review

1. **sh7 v28** (`گریزان ز باد اندرآید به آب`): the Ganjoor text, the reading printed in the Khaleghi-Motlagh edition, and the verse cited in Dehkhoda differ. The first half-line and its relation to the advice to hurry need textual collation.
2. **sh8 v28** (`ز جنگ پیاده بپیچید سر`): the available explanation at IvaVajeh takes the line in a direction that conflicts with the contextual reading. Determine the verb and relation between the two half-lines by collation and specialist review.

## Sources consulted

- [Ganjoor, Kamoos sh6](https://ganjoor.net/ferdousi/shahname/kamoos/sh6), [sh7](https://ganjoor.net/ferdousi/shahname/kamoos/sh7), [sh8](https://ganjoor.net/ferdousi/shahname/kamoos/sh8)
- [Dehkhoda, بازور](https://vajehyab.com/dehkhoda/%D8%A8%D8%A7%D8%B2%D9%88%D8%B1), [مولیدن](https://vajehyab.com/dehkhoda/%D9%85%D9%88%D9%84%DB%8C%D8%AF%D9%86), [خودکام](https://vajehyab.com/dehkhoda/%D8%AE%D9%88%D8%AF%DA%A9%D8%A7%D9%85), and [برفروختن](https://vajehyab.com/dehkhoda/%D8%A8%D8%B1%D9%81%D8%B1%D9%88%D8%AE%D8%AA%D9%86)
- [Khaleghi-Motlagh, Shahnameh, vol. 3](https://zozanage.com/download/pdf/shahnameh/khaleghi/Shahnameh-Khaleghi_Motlagh-jeld3-hiWord_ir.pdf)
- [IvaVajeh, Kamoos](https://ivajeh.ir/ganjine/Ferdowsi/shahname/kamoos/1504)

## Change records

- `.local-upload-metadata/classics-text/apply-kamoos-6-8-qc.cjs` — transactional Draft corrections and section QC/history.
- `.local-upload-metadata/classics-text/followup-kamoos-6-8-qc.cjs` — final wording refinements with history.
- `.local-upload-metadata/classics-text/audit-kamoos-6-8.cjs` — read-only coverage and QC inspection.
