Already have a resume? Turn it into an import-ready Europass CV using your preferred AI assistant. No manual form filling, coding or paid API required.

[![Europass Copilot in 19 seconds. Get the guide, attach it with your resume, check the XML and finish in Europass. Select the preview to download the narrated video.](docs/walkthrough.gif)](https://github.com/abhi06032005/europass-cv-generator/raw/refs/heads/main/docs/walkthrough.mp4)

<p align="center">
  <a href="https://github.com/abhi06032005/europass-cv-generator/raw/refs/heads/main/docs/walkthrough.mp4"><strong>▶ Get the narrated video</strong> (19 seconds, MP4)</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/abhi06032005/europass-cv-generator/raw/refs/heads/main/EUROPASS-AI.txt"><strong>Download the AI guide</strong></a>
  &nbsp; · &nbsp;
  <a href="#copy-this-prompt"><strong>Copy the prompt</strong></a>
</p>

# Europass Copilot

Your AI assistant prepares a file that Europass can read. You review the details, pick a template and download your PDF in the official editor. You never need to write XML.

## How to make your CV

1. **Get the guide.** Save [EUROPASS-AI.txt](https://github.com/abhi06032005/europass-cv-generator/raw/refs/heads/main/EUROPASS-AI.txt). If it opens in your browser, use **Save as** or copy the [full instructions](EUROPASS-AI.md).
2. **Start a new AI chat.** Attach the guide and your resume together. A PDF or Word document works if your assistant can read it. You can also paste your resume as text. Send the prompt below.
3. **Save the reply.** Answer any questions, review the details and download `Europass-CV.xml`. If you get a block of text, [turn it into a file](#if-your-assistant-returns-text).
4. **Finish in the [official Europass editor](https://europa.eu/europass/eportfolio/screen/cv-editor?lang=en).** Choose **Start by uploading a Europass CV** → **Select file** and open `Europass-CV.xml`. Check the sections, dates and links. Choose a template and download your PDF.

## Copy this prompt

Use the copy button on the code block. If your assistant can open public links, the prompt also works as a request to fetch the guide.

```text
Turn my resume into a Europass CV. Follow the attached EUROPASS-AI.txt.
If it’s missing, read the guide here or ask me to paste it:
https://raw.githubusercontent.com/abhi06032005/europass-cv-generator/main/EUROPASS-AI.txt

Keep my wording, dates, grades, achievements and links. Don’t invent facts.
Ask me one short set of questions if essential information is missing.

Give me the complete Europass Candidate XML as a file named Europass-CV.xml.
If you can’t attach a file, put the entire XML in one code block.
Tell me what you checked and what I should review before importing.
```

**Want shorter wording?** Add “Use optimised conversion. Shorten descriptions without changing any facts or numbers.” The default is faithful conversion.

[ChatGPT guide](prompts/chatgpt.md) · [Claude guide](prompts/claude.md) · [Gemini guide](prompts/gemini.md) · [Other assistants](prompts/universal.md)

## If your assistant returns text

The free offline checker turns the reply into a downloadable XML file. It also shows how many entries it found in each section.

1. [Download the offline kit](https://github.com/abhi06032005/europass-cv-generator/archive/refs/heads/main.zip), unzip it and open **website → index.html** in your browser.
2. Scroll to **Check your CV file**. Paste the XML from the chat and select **Check XML**.
3. Review the section preview. If anything is missing, ask the assistant for a corrected, complete file. Otherwise, select **Download XML** and return to [Europass](https://europa.eu/europass/eportfolio/screen/cv-editor?lang=en).

The kit also has the **Get AI instructions** and **Copy prompt** buttons shown in the video.

<details>
<summary><strong>Try a fictional CV before sharing your own</strong></summary>

Choose **Try an example** in the checker. Zoë has two research projects, *Delta survey* and *River atlas*. Look for **Research · 2** in the preview. After importing, check that both titles and the survey link are still there.

![The offline checker showing two research entries, one publication and other sections from Zoë’s fictional CV](docs/checker.png)

[View the source facts](examples/erasmus.json) · [Download the example XML](https://github.com/abhi06032005/europass-cv-generator/raw/refs/heads/main/examples/erasmus.xml)

</details>

## Make changes in the same chat

Keep the latest XML as a backup. If you start a new chat, attach that file and the guide again.

```text
Move education to the top and remove About me. Rename Research to Fieldwork.
Keep both projects, their dates and all supporting links.
Leave everything else unchanged and return the complete updated XML file.
```

You can also [edit an existing Europass CV](prompts/edit-existing-cv.md). Use its XML when possible. Some assistants can only read the visible text of a PDF and may miss embedded links.

## Privacy and compatibility

- **Your data.** The checker runs in your browser. Your AI provider and Europass handle anything you send them under their own policies. Remove sensitive details you don’t need and never post a real CV in a public issue. [Privacy and security](SECURITY.md)
- **What’s verified.** The walkthrough uses a fictional CV and an illustrated AI chat. The browser checks common mistakes. Free-tier chatbot workflows and a complete official import and PDF export remain unverified. [See the compatibility record](docs/compatibility.md)

<details>
<summary><strong>For developers and coding agents</strong></summary>

[Agent skill](SKILL.md) · [Local commands](docs/development.md) · [JSON input](docs/cv-json.md) · [XML reference](docs/format.md) · [Code lists](docs/codifications.md) · [Contributing](CONTRIBUTING.md)

The local tools generate Candidate XML, extract supported PDF attachments and validate against an unofficial reconstruction of the schema. Local validation alone cannot confirm that Europass will display every entry.

</details>

## Credits

Europass Copilot is an independent open-source project with no affiliation with the European Commission.

Based on [europass-cv by Stefano Zeppieri](https://github.com/J0ker98/europass-cv/tree/2478b3497d1555208014e871b69b446b3800de05), copyright 2026 Stefano Zeppieri, [CC BY 4.0](LICENSE). Copilot adds the portable AI guide, offline checker, editing tools, validation rules, examples and walkthrough. [Attribution and changes](NOTICE.md)
