# ez-resume

Open index.html in current Chrome or Edge. All runtime assets are embedded. There is no server. Use File → Start blank or edit the example. Download PDF saves the compiled file. File → Save editable JSON creates a portable backup. Browser storage can be cleared and can be specific to the file location. Auto-save includes all personal data in the form, so use a private device.

Use the Text view to check the extracted PDF reading order. Duplicate entries and reorder bullets with their toolbar controls. Use **bold**, *italic* and [label](https://example.com) in entry fields. The bundled pdfLaTeX fonts target Latin text. Avoid emoji and unsupported scripts. Check long links for overflow. The LaTeX tab shows read-only source for export and external editing. JSON import accepts ez-resume files only.

## Development

Use Node 22.18+ and run `npm ci`, then `node build.cjs` to create index.html in this directory. Optional smoke test with Chrome installed — `node flow.cjs`. This writes a test screenshot and result files in the current directory.

- shell.html and theme.css contain the interface and styles.
- app.js manages forms, local persistence, preview and downloads.
- resume.js generates pdfLaTeX source.
- engine.js and worker.js run tstex in a dedicated worker with in-memory assets.
- i.json and assets/ contain the index and selected TeX files from https://lsd-cat.github.io/tstex/bundles/minimal/ including Computer Modern and LaTeX. Original package terms and notices apply.
- tstex is GPL-3.0-or-later. See https://github.com/lsd-cat/tstex for compiler source. PDF.js, Lucide and Inter license texts are in licenses/. Exact package versions are in package-lock.json.


## Photos, files and layout

Under Personal details, choose Add photo to crop a JPEG, PNG or WebP locally. The original file is discarded after cropping. Hide the photo to produce a photo-free PDF. JSON backups retain the crop even when hidden. Remove the photo before exporting JSON if you do not want it included.

The LaTeX download includes a comment containing the visible resume data for reimport. With a visible photo, extract the ZIP and compile resume.tex with portrait.jpg beside it. Importing that .tex uses the embedded editor data and does not reapply later manual edits or the image. Other .tex files have basic text conversion for standard sections, subsections and items. Imported source is never executed. Use JSON for a complete round trip.

File → My resumes lets you duplicate, switch and delete browser-local resumes. The storage quota is shared with photos. Keep backups in JSON. Layout → Fit to one page tries smaller spacing, margins and font sizes down to 10 pt unless already smaller. The fitter keeps all content and restores the original layout if necessary. Review flags common missing fields and potential overflow. Check the PDF yourself before applying.

extras.js handles these controls. Run node extended.cjs for the longer headless Chrome workflow, including photo and fit checks. Test files are generated beside index.html.

