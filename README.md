<p align="center">
  <img src="ez-small.png" width="64" height="64" alt="">
</p>

<h1 align="center">ezresume</h1>

<p align="center">
  Build a LaTeX resume in your browser without writing LaTeX.
</p>

<p align="center">
  <strong><a href="https://ggez-resume.vercel.app/">Open ezresume</a></strong>
  &nbsp; · &nbsp; <a href="sample/resume.pdf">View a sample PDF</a>
  &nbsp; · &nbsp; <a href="#offline-use">Use it offline</a>
</p>

Fill in your details, watch the PDF update as you type, and download it when you're ready. No account, installation or watermark. Your browser runs the LaTeX compiler locally.

[![The ezresume editor with personal details on the left and a live one-page resume on the right](docs/editor.png)](https://ggez-resume.vercel.app/)

## Make your first resume

1. [Open the editor](https://ggez-resume.vercel.app/) and edit the example, or choose **File → Start blank**.
2. Enter your contact details. Use **Add section** for experience, education, projects, skills, a summary or a custom section.
3. Open **Style** to choose a template, paper size, font size and spacing. **Fit to one page** tries smaller settings without deleting content. If the resume still spans multiple pages, it restores your layout.
4. Open **Check** for missing information and formatting warnings. Switch the preview to **Text** to inspect the reading order a PDF parser sees. Results can vary between applicant tracking systems.
5. Choose **Download PDF** to apply for a job. Use **File → Save editable JSON** to keep a copy you can edit later.

### Tailor a resume for each application

Use **Files → Duplicate current resume** to create a new version. Hide individual entries with the eye button, reorder sections, or highlight a project by adding its GitHub repository. A value like `Echidna122/ez-resume` adds a clickable GitHub icon beside the project title.

The four templates are **Classic**, **Modern**, **Editorial** and **Compact**. You can also add a cropped photo, change its size and position, or hide it for a particular application.

<details>
<summary>See the template picker in dark mode</summary>

![The four templates and page layout controls with the Modern resume preview](docs/templates.png)

</details>

## Your files and privacy

| Format | When to use it | What it includes |
| --- | --- | --- |
| PDF | Send an application | Visible content, clickable links and any visible photo |
| JSON | Back up or move a resume | Editable fields, layout settings, **hidden entries and the saved photo**, even when hidden |
| LaTeX | Edit the source in another tool | Visible resume data and a reimport comment. A visible photo is bundled with the source in a ZIP |

The editor processes your text, photos and PDFs on your device. The hosted site requests app files from its host, which can receive ordinary request information such as your IP address. The editor does not upload your resume for compilation.

**Autosave is local to this browser profile and site address.** Anyone using the same profile can access saved resumes. Clearing site data can erase them. Export JSON before switching devices, browsers or domains, then use **File → Import JSON** to restore your work.

## Offline use

- **From the website**, open **Settings → Offline access → Save for offline use** and wait for confirmation before disconnecting.
- **As a standalone file**, download [index.html](index.html) using GitHub's **Download raw file** button. Open the saved file in Chrome or Edge. It includes the compiler, fonts and PDF tools.

The standalone file and hosted editor have separate browser storage. Move resumes between them using JSON.

## Current limitations

- The bundled fonts work best with Latin text. Some scripts and emoji cannot be rendered, and PDF readers may extract accents differently.
- LaTeX import recognizes basic sections, subsections and list items. Custom macros, formatting and manual changes to an exported file may not carry over. Use JSON for a complete backup.
- Photos and long links can affect page layout. Check the final PDF before sending it.

## Development

Use **Node.js 22.18 or newer** and npm. From the repository root, run

```sh
npm ci
npm run build
```

Serve `dist/` with a static HTTP server. For a standalone build, run `npm run offline` and open the generated root `index.html`.

| Command | Purpose |
| --- | --- |
| `npm run sample` | Rebuild the standalone editor and refresh the example after changing the template or sample data |
| `npm test` | Test the hosted build with Chrome and a temporary local server |
| `npm run test:all` | Run the hosted and standalone tests after building both versions |
| `npm run benchmark` | Measure local startup, compilation and preview times |

The sample generator and browser tests require Chrome. See [DEVELOPMENT.md](DEVELOPMENT.md) for architecture, test details, and [third-party notices](licenses/).

### Deploy to Vercel

Import the repository in Vercel and keep the root directory at `./`. The included [vercel.json](vercel.json) sets the install command to `npm ci`, runs `npm run build` and publishes `dist/`. No environment variables or application backend are required.

## Feedback

[Report a bug or suggest an improvement](https://github.com/Echidna122/ez-resume/issues). Include your browser, device and steps to reproduce the issue. Use fictional details in screenshots and examples to protect your personal information.

---

made by [Tushyaansh](https://tushyaansh-portfolio.vercel.app/) :)
