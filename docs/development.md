# Local development

Students can use EUROPASS-AI.txt alone. Developers need Node 20+ and Python 3.10+ with lxml. From the repository root, in a virtual environment, run

~~~sh
python -m pip install -r requirements.txt
node tools/build-cv.mjs examples/erasmus.json result.xml
python tools/validate.py --level 1 result.xml
python tools/validate.py result.xml
python tools/edit.py result.xml changed.xml --rename Research Fieldwork --first Fieldwork --remove-summary --template Template2
python tools/validate.py changed.xml
npm test
npm run site
~~~

The generator and extractor accept an optional new output path for reliable UTF-8 on Windows. Without it, capture stdout as UTF-8. Keep private inputs and results outside the checkout. Use a new path for each edit. Level 2 failures leave no file by default. Use --keep-unverified only to save an explicitly unverified copy for manual review when preserving extensions. The summary, first section, heading and template options can be used independently. Rename precedes ordering. For other natural-language requests the assistant edits the tree per [SKILL.md](../SKILL.md).

For PDFs with a raw or Flate-compressed Candidate attachment, use `node tools/extract-xml.mjs exported.pdf source.xml` and validate before editing. The stream scanner cannot handle every PDF layout or encrypted content. It rejects multiple Candidate-like attachments; use a full attachment extractor and select the intended file. It does not validate extracted XML. There is no built-in OCR, general PDF reader, DOCX parser, LLM or MCP service.

## Validation

1. Level 1 parses UTF-8 XML without resolving entities, checks core elements and rejects DTDs and processing instructions.
2. Level 2 runs the pinned local unofficial XSD plus conservative the generator checks including real dates, links, title presence, phone structure, skill uniqueness and explicit rendering entries. The CLI returns a nonzero status on errors. The historical references describe upstream behaviour. The generator also requires custom headings explicitly for ordering. Unrecognised extensions may fail XSD. Neither local validator checks all country/prefix assignments, live code lists, prose, facts or every importer behaviour. The browser implements a subset and displays a local preview.
3. Level 3 requires a manual [editor check](compatibility.md) with fictional data. There is no automated uploader.

## Browser and Pages

Open website/index.html directly or build the self-contained static directory with `npm run site`. The dist directory can be published as a GitHub Pages artifact. CI does not publish it. The website uses no CDN or network APIs. To run the optional integration test with Chrome installed, install Python Playwright in your developer environment and run `python tests/browser.py` after building. Use CHROMIUM_EXECUTABLE to point at a locally installed Chromium, or install a browser with python -m playwright install chromium. This writes fictional screenshots to dist. Build in a clean checkout for deployment.

## Agent setup

- Codex users can point the current session at SKILL.md in this checkout and ask it to follow the workflow using local files. Keep real resumes outside the project.
- Claude Code users can start in this checkout and ask it to read SKILL.md and EUROPASS-AI.txt, convert a named source and report validation output.
- Other agents should load EUROPASS-AI.txt first. With shell access, follow SKILL.md. Otherwise deliver the complete XML text. These instructions do not certify individual integrations.
