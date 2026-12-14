# Engineering QA register

Base: `50f7a18227aa9446c6533fd3e9aea100dc0143fc`. All sample résumés are fictional. The baseline’s 15 unittest methods passed before changes.

| ID | Severity / area | Baseline reproduction and expected behavior | Change and verification |
|---|---|---|---|
| QA-01 | High / JSON → XML | Add `education[0].grades="91/100"` to student.json. Build and validator both returned 0 but the grade was missing. Reject the misspelling or preserve the fact instead. | Strict nested field validation, diagnostic naming the field, no output. Regression verifies this and 11 other invalid cases. |
| QA-02 | High / design defaults | Set template name to Template999 and pageNumbers to the string "false". Build and validator passed, and output contained pageNumbers=true. | Generator rejects unknown template and string booleans; Python and browser reject unsupported template names. |
| QA-03 | Medium / dates | Education start `" 2025 "` and end `"2024"` produced XML instead of being rejected. The builder compared raw strings before trimming. | Validate and trim before comparing; reject the reversed range. Tests also preserve year-only precision and a valid early leap date (0096-02-29). |
| QA-04 | Medium / headings and skills | Add same heading with extra whitespace; use two equivalent accents or put an already listed skill in a group. Output could have inconsistent headings or an empty group. | NFC, consistent whitespace comparison, exact matching of reserved keys, keep case variants, drop empty duplicate-only groups. Semantic tests cover links, order and display spelling. |
| QA-05 | Medium / existing XML | Edit a CV containing an extension. The CLI wrote the file then exited as failed on XSD. | Strict CLI leaves no output on XSD failure. Explicit manual-review output preserves extensions and never overwrites existing files. |
| QA-06 | High / PDF recovery | A PDF with two simple Candidate streams was accepted and the first printed. The user cannot tell which CV was intended. | Reject ambiguity and report unsupported streams. Local PDF fixtures simulate attachments; no real editor export is claimed. |
| QA-07 | Medium / onboarding | No confirmed Pages deployment; downloading an offline folder is awkward for students. | A checked-in one-file checker and a three-step README. Offline asset parity tested; browser CI checks guide download, XML preview/download and narrow viewport. |
| QA-08 | Medium / Chromium mobile | GitHub Actions reproduced horizontal overflow at 375 px after opening the clipboard fallback. The revealed prompt contains an unbroken URL. | Allow the URL to wrap and the hero grid item to shrink. Retain the browser assertion. |

## Evidence

- Linux, Node 24.24.0, Python 3.12.16, lxml 6.1.1: baseline 15/15 unittest methods; after changes 23/23 unittest methods. One method tests 12 invalid inputs and ensures no file or stdout. The example test validates 4/4 JSON examples and 3/3 checked-in XML examples; semantic tests cover the student, developer and Erasmus specimens and a 300-entry publication profile. These counts are not real-world success rates.
- `npm run site`, `git diff --check`, and JS syntax checks are offline. Browser startup initially failed because the installed Chromium launcher had no underlying binary; downloading a Playwright browser was blocked with HTTP 403. Remote CI is separate.
- The actual guest editor reached the file chooser and announced XML/PDF support, but the cloud chooser did not complete. **No XML import, official PDF export, or free-tier chatbot run is confirmed in this pass.** See the compatibility procedure for the outstanding actual import and round trip.
- The historical walkthrough assets are not advertised as release evidence. Licensing, upstream source and modification history remain in NOTICE and retained file headers.

## Unresolved / release gates

- Complete official import and PDF round trips on representative fixtures, checking exact content, section order, dates, grade, language and links after a template change and an edit.
- Run free-tier attachment, direct link, text-only, downloadable file, output-limit and edit workflows in authorized fresh sessions. No evidence yet justifies universal platform compatibility or publishing a compact guide.
- Add layout-aware PDF/DOCX, scanned/unreadable and wider multilingual fixtures; the project does not ship OCR or a general document parser. Expand cross-browser and accessibility coverage and verify any Pages deployment before linking it.
- Only common conditions are shared across the browser, builder and Python validator. Template names are limited to the three locally supported choices; other style values, actual country assignments and live codifications are not exhaustively verified. The browser does not run XSD. Treat the branch as reviewable, **not release-certified**.
