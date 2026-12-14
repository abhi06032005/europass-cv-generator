# Europass CV Generator

Maintained by **Abhijeet Nayak**.

Already have a résumé? Ask your AI assistant to convert it, then review it in Europass instead of retyping your details.

**Why use it?** Automate the repetitive middle step: turning your existing CV or AI chat into structured Europass data instead of manually filling every field. Keep the official editor for final review, template selection and PDF export. No GitHub account, cloning, installation or API key is needed to use the offline converter.

1. **Get the [AI instructions](https://raw.githubusercontent.com/abhi06032005/europass-cv-generator/main/EUROPASS-AI.txt).** Attach the file and your résumé to a new chat, or paste both as text. Send the prompt below.
2. **Generate and check the XML.** [Download the offline converter](https://github.com/abhi06032005/europass-cv-generator/raw/refs/heads/main/website/europass-checker.html), open it in your browser, paste or upload the AI’s JSON or XML, and choose **Check / convert → Download XML**. If XML has a known namespace mistake, choose **Repair known XML errors** and review the result. Your original input stays unchanged.
3. **Finish in the [official Europass editor](https://europa.eu/europass/eportfolio/screen/cv-editor?lang=en).** Choose **Start by uploading a Europass CV**, select the file, and check that all content appears. Choose your template and download the PDF.

   ![Select the highlighted third option: Start by uploading a Europass CV](docs/europass-upload-highlighted.webp)

### Convert an existing CV (instant mode)

```text
Convert my résumé into one cv-data.json file using the generator-input format in the attached EUROPASS-AI.txt.
If it is missing, read the complete guide at:
https://raw.githubusercontent.com/abhi06032005/europass-cv-generator/main/EUROPASS-AI.txt
If you cannot access it, ask me to paste or attach it. Do not guess the format.
Keep my facts, dates, grades, links and names. Ask once for essential gaps.
Give me a downloadable cv-data.json, or one complete JSON block if downloads
aren't available. I will convert it locally to XML. Tell me which checks you actually ran.
If I explicitly request XML instead, use the exact Candidate format in the guide.
```

### Build your CV gradually (interactive mode)

Don't have a finished résumé yet? Start a new chat with the AI instructions and this prompt, then share information at your own pace.

```text
I want to build my Europass CV gradually in this conversation.
Read and follow the complete EUROPASS-AI.txt from my attachment or:
https://raw.githubusercontent.com/abhi06032005/europass-cv-generator/main/EUROPASS-AI.txt
If you cannot access it, ask me to attach or paste it.
Keep applying the guide throughout this conversation.
I will share my education, work, projects, research, achievements and skills over time.
Maintain a structured CV draft, preserve all facts and links, and apply my corrections.
Do not generate final CV data until I ask. When I say "Save progress", give me a complete
cv-progress.json checkpoint. When I say "Generate my Europass CV", give me the
complete cv-data.json for local conversion, or XML if I explicitly request it.
```

| Say this | What the assistant should do |
| --- | --- |
| Start my CV | Start a draft from the information already supplied. |
| Add this | Add or correct information without losing other entries. |
| Show my CV | Show the current draft and any unresolved details. |
| Save progress | Return a complete `cv-progress.json` checkpoint. |
| Resume my CV | Load the supplied checkpoint and continue. |
| Generate my Europass CV | Generate complete CV data for local conversion, or XML on request. |

### When your CV is ready, ask for the downloadable XML

If you have already built or edited your CV in an AI conversation, you do not need to start again. Once you are happy with the content, send this final prompt in the same chat:

```text
My CV is ready. Give me the complete downloadable Europass-CV.xml
according to the latest instructions in this repository:
https://github.com/abhi06032005/europass-cv-generator

Use all confirmed information and corrections from this conversation.
Read EUROPASS-AI.txt before generating; if you cannot access it, ask me to attach it.
Use the repository's deterministic generator if you can run it.
Preserve every section, date, grade and link. Do not invent or omit facts.
Report only checks you actually performed. If you cannot create a file,
return one complete XML code block that I can save with the offline converter.
```

Check the downloaded XML in the [offline converter](https://github.com/abhi06032005/europass-cv-generator/raw/refs/heads/main/website/europass-checker.html) before importing it. If direct XML fails or cannot be reliably generated, ask for `cv-data.json` instead and use **Check / convert → Download XML**. The official editor is the final compatibility check.

**Continue in another chat or AI assistant:** upload your saved checkpoint and the current AI instructions, then say "Resume my CV". If downloads are unavailable, save the complete JSON code block as UTF-8 plain text named `cv-progress.json`. Keep the original files for existing Europass CVs, especially if they contain extensions. Checkpoints contain personal data; keep them private. Chat memory, file creation and context retention are not guaranteed. This conversational workflow is instruction-based and has not yet been verified on free-tier chatbots.

**Import rejected?** If Europass says “The file is not Europass compliant”, open the offline converter and check the XML. Repair known namespace errors if offered, or ask the AI for `cv-data.json` and convert locally. Local checks are not official import verification.

**Try it without sharing personal data:** Open the offline checker and select **Try an example**, or use the [fictional Erasmus CV](examples/erasmus.json). Its preview should show two Research entries.

**Before relying on it:** The checker runs on your device, but anything you upload to an AI assistant is handled by that provider. Local validation does not prove official import, and free-tier capabilities differ. See the [compatibility and test record](docs/compatibility.md) for verified results and gaps.

[Developer tools and native agent setup](docs/development.md) · [Engineering QA](docs/qa.md) · [Changelog](CHANGELOG.md) · [License and upstream attribution](NOTICE.md)

### Feedback and support

If something breaks, please [open an issue](https://github.com/abhi06032005/europass-cv-generator/issues) with the AI assistant used, the error message and the step that failed. Use fictional or anonymised data; do not post your personal CV publicly.

If you find this project useful, a GitHub star would mean a lot.

This independent project is not affiliated with or endorsed by the European Commission.
