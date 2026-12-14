# Europass CV Generator

Already have a résumé? Ask your AI assistant to convert it, then review it in Europass instead of retyping your details.

1. **Get the [AI instructions](https://raw.githubusercontent.com/abhi06032005/europass-cv-generator/main/EUROPASS-AI.txt).** Attach the file and your résumé to a new chat, or paste both as text. Send the prompt below.
2. **Save the XML.** If your assistant returns text instead of a file, [download the offline checker](https://github.com/abhi06032005/europass-cv-generator/raw/refs/heads/main/website/europass-checker.html), open it in your browser, paste the whole XML, and select **Check XML → Download XML**.
3. **Finish in the [official Europass editor](https://europa.eu/europass/eportfolio/screen/cv-editor?lang=en).** Choose **Start by uploading a Europass CV**, select the file, and check that all content appears. Choose your template and download the PDF.

   ![Select the highlighted third option: Start by uploading a Europass CV](docs/europass-upload-highlighted.webp)

### Convert an existing CV (instant mode)

```text
Convert my résumé into one Europass Candidate XML file using the attached EUROPASS-AI.txt.
If it is missing, read the complete guide at:
https://raw.githubusercontent.com/abhi06032005/europass-cv-generator/main/EUROPASS-AI.txt
If you cannot access it, ask me to paste or attach it. Do not guess the format.
Keep my facts, dates, grades, links and names. Ask once for essential gaps.
Give me a downloadable Europass-CV.xml, or one complete XML block if downloads
aren't available. Tell me which checks you actually ran.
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
Do not generate XML until I ask. When I say "Save progress", give me a complete
cv-progress.json checkpoint. When I say "Generate my Europass CV", give me the
complete downloadable Europass-CV.xml (or one complete XML code block).
```

| Say this | What the assistant should do |
| --- | --- |
| Start my CV | Start a draft from the information already supplied. |
| Add this | Add or correct information without losing other entries. |
| Show my CV | Show the current draft and any unresolved details. |
| Save progress | Return a complete `cv-progress.json` checkpoint. |
| Resume my CV | Load the supplied checkpoint and continue. |
| Generate my Europass CV | Generate the complete XML for official import. |

**Continue in another chat or AI assistant:** upload your saved checkpoint and the current AI instructions, then say "Resume my CV". If downloads are unavailable, save the complete JSON code block as UTF-8 plain text named `cv-progress.json`. Keep the original files for existing Europass CVs, especially if they contain extensions. Checkpoints contain personal data; keep them private. Chat memory, file creation and context retention are not guaranteed. This conversational workflow is instruction-based and has not yet been verified on free-tier chatbots.

**Try it without sharing personal data:** Open the offline checker and select **Try an example**, or use the [fictional Erasmus CV](examples/erasmus.json). Its preview should show two Research entries.

**Before relying on it:** The checker runs on your device, but anything you upload to an AI assistant is handled by that provider. Local validation does not prove official import, and free-tier capabilities differ. See the [compatibility and test record](docs/compatibility.md) for verified results and gaps.

[Developer tools and native agent setup](docs/development.md) · [Engineering QA](docs/qa.md) · [Changelog](CHANGELOG.md) · [License and upstream attribution](NOTICE.md)

This independent project is not affiliated with or endorsed by the European Commission.
