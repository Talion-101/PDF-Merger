# PDF Merger Web App (Feature-rich)

A dark-themed, user-friendly PDF Merger for browser (GitHub Pages compatible) with features matching the desktop app.

## Features
- Add, remove, reorder PDF files
- Merge and download merged PDF
- Preview merged PDF with page navigation, zoom, fit width
- Thumbnails and page jump
- Status messages
- Dark theme, easy UI, no animations
- Works entirely client-side (privacy safe)

## How to deploy to GitHub Pages
1. Create a new GitHub repository and push the contents of the `web` folder (`index.html`, `style.css`, `script.js`, `README.md`, `.nojekyll`).
2. In your repo, go to Settings > Pages.
3. Set the source to the `main` branch and `/web` folder (or root if you move files).
4. Save and visit your GitHub Pages URL (shown in settings).

## Usage
- Open the web app in your browser.
- Select two or more PDF files.
- Use the file list controls to reorder or remove files.
- Click "Merge PDFs".
- Preview the merged PDF, navigate pages, zoom, and download.

## Credits
- Uses [PDF-lib](https://pdf-lib.js.org/) for PDF merging.
- Uses [PDF.js](https://mozilla.github.io/pdf.js/) for PDF preview.
