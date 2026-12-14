# Compatibility record · 14 December 2026

The browser showed signed-out ChatGPT and Gemini and a Claude sign-in page. No confirmed free-tier test accounts were available. These rows record availability checks only. A dash means untested. No assistant is certified here.

| Workflow | Repository read | Guide upload | Resume read | Complete XML | Download | Import | Data loss | Fallback |
|---|---|---|---|---|---|---|---|---|
| ChatGPT Free · unverified | — | — | — | — | — | — | — | — |
| Claude Free · unverified | — | — | — | — | — | — | — | — |
| Gemini Free · unverified | — | — | — | — | — | — | — | — |
| Other assistants · unverified | — | — | — | — | — | — | — | — |

## What ran locally

- Node 24, Python 3.13 and lxml 6.1 on Windows. All 15 automated test methods passed. Fixtures include education only, internships, a scholarship application, missing optional fields, Unicode and multilingual text, date precision, HTML, query parameters, repeated custom records, duplicate skills, unsafe input, a 300-publication CV, explicit edits and simulated attachment recovery.
- The test for natural language uses a manually translated edit request. The embedded PDF test uses a synthetic stream. No chatbot comprehension, real PDF export or prompt-injection resistance is established by those tests.
- Chrome browser test passed for example, file input, pasted XML with fences, invalid data, section preview, XML download and local revalidation. No HTTP requests were observed in that offline test. The browser itself only performs basic checks. The later offline guide download change was recorded for the walkthrough and has a new browser assertion that has not yet been run.

## Official verification

The [editor](https://europa.eu/europass/eportfolio/screen/cv-editor?lang=en) displayed an upload dialog accepting Europass XML. No completed import, interactive edit or PDF round trip has been verified for this release.

To repeat the manual test, use [only the fictional fixture](../examples/erasmus.xml). Choose “Start by uploading a Europass CV” and select the file. Check Zoë Kovač, 84/100, 2023-06 to 2023-08, preprint status, both Research records, the 2024-02-29 date, both query parameters in the map URL, award, volunteering, two languages and QGIS. Verify education precedes research and research precedes work. Edit one title, change template, export a PDF and extract its attachment. Compare the same values and the requested edit. Record any missing section, date precision or inactive hyperlink.

For each assistant, start a fresh chat with the platform prompt, test link and attachment separately, then repeat using the fictional resume in examples/student.json as text. Record the date, tier, model if known, capabilities, losses and fallback in the matrix. Never use real CVs in public tests.

## Current review branch

See [the QA register](qa.md) for this branch’s local results and outstanding gates. The official guest editor listed Europass XML and Europass PDF with XML (20 MB); the browser did not provide a working file chooser to complete the test. No new real editor imports, exported-PDF round trips or verified free-tier chatbot runs are claimed here.
