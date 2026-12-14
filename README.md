Already have a resume? Turn it into an import-ready Europass CV using your preferred AI assistant. No manual form filling, coding or paid API required.

1. **Upload your resume** to your preferred AI assistant, or paste the text.
2. **Give it [EUROPASS-AI.txt](https://raw.githubusercontent.com/abhi06032005/europass-cv-generator/main/EUROPASS-AI.txt)** and the prompt below. If the file opens in a tab, save it or copy the full text.
3. **Download the generated XML.** Review any missing details with your assistant first.
4. **Import it into the [official Europass editor](https://europa.eu/europass/eportfolio/screen/cv-editor?lang=en)** using “Start by uploading a Europass CV”. Check the entries, choose a template and download your PDF there.

> Follow the attached EUROPASS-AI.txt or read it at https://github.com/abhi06032005/europass-cv-generator . Convert my resume faithfully. Ask once for essential missing details. Give me the whole Europass Candidate XML as a downloadable file, or one complete code block if downloads are unavailable. Tell me which checks you actually ran.

**Europass Copilot** is an independent open-source project with no European Commission affiliation. It uses an unofficial reconstruction of the format. Check the [test record](docs/compatibility.md) before relying on a particular assistant or submitting a CV.

## If you get text instead of a file

[Download the offline kit](https://github.com/abhi06032005/europass-cv-generator/archive/refs/heads/main.zip), extract it and open **website → index.html** in a browser. Paste the answer in **Check your CV file**, choose **Check XML**, review the sections and select **Download XML**. You can also save just the code as UTF-8 plain text named `Europass-CV.xml` with no extra .txt extension.

## See a fictional application

Zoë has a geography degree, two research projects and a preprint. Open the kit and choose **Try an example**. Look for **Research · 2** in the preview. Compare the [source facts](examples/erasmus.json) and [result](examples/erasmus.xml). After importing, check that both project titles and the survey link survived.

![Local section preview of Zoë's fictional application](docs/checker.png)

## Make changes in the same chat

> Put education first, remove About me, rename Research to Fieldwork and keep both projects and their links. Return the complete updated file.

Faithful conversion retains your wording by default. Ask for **optimised conversion** for more concise writing. Check all dates, numbers, language levels, publication status and URLs. Template and custom heading order may need adjustment in the official editor.

[ChatGPT](prompts/chatgpt.md) · [Claude](prompts/claude.md) · [Gemini](prompts/gemini.md) · [Other assistants](prompts/universal.md) · [Editing](prompts/edit-existing-cv.md) · [Readable instructions](EUROPASS-AI.md)

## Your data

The checker runs in your browser. This project has no upload server, tracking or API key. The AI provider and Europass process what you choose to share with them under their respective policies. Remove sensitive details before using a chatbot. Never share a real CV in an issue. See [privacy and security](SECURITY.md).

## For developers and coding agents

See [agent instructions](SKILL.md), [local commands](docs/development.md), [JSON input](docs/cv-json.md), [XML reference](docs/format.md), [value lists](docs/codifications.md) and [contributing](CONTRIBUTING.md). PDF and DOCX reading depend on the assistant, except for the included extractor for supported Europass PDF attachments.

## Credits

Based on [europass-cv by Stefano Zeppieri](https://github.com/J0ker98/europass-cv/tree/2478b3497d1555208014e871b69b446b3800de05), copyright 2026 Stefano Zeppieri, [CC BY 4.0](LICENSE). Copilot adds portable instructions, safer local tools, validation, examples, tests and a browser checker. See [NOTICE](NOTICE.md) for changes and provenance.
