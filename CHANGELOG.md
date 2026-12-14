# Changelog

## Unreleased

- Prefer AI-generated CV data with deterministic local JSON-to-XML conversion; share the generator across CLI and browser.
- Detect and explicitly repair known unprefixed rich-text fields (including publication descriptions), preserve the original input and add regression checks. Local checks remain distinct from official import.

- Add an interactive CV-building workflow and portable JSON checkpoints for continuing across chats or assistants; free-tier behavior remains unverified.

- Reject unknown and mistyped résumé fields before generating XML, with field paths and no output on failure.
- Keep date precision, normalize date whitespace before ordering, validate historical leap years, and align digital skill and heading comparisons across local tools.
- Make file output exclusive and atomic; refuse ambiguous PDF attachments and explicitly distinguish incomplete extraction from official round-trip evidence.
- Keep the independent Europass CV Generator name across the workflow while preserving upstream credit.
- Add a one-file offline checker download and no-code onboarding instructions, and extend Linux, Windows and Chromium CI coverage.
- Record reproducible defects, automated verification and unverified release gates in [QA](docs/qa.md) and [Compatibility](docs/compatibility.md).
