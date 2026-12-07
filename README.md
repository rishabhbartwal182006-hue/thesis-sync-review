# ThesisSync — Collaborative Thesis & Slide Review Platform

A visual **Before / After** review platform built for collaborating on **PDF thesis reports** and **PPTX presentations** — designed so an editor can apply AI-assisted improvements while a reviewer inspects every change, compares versions with a photo-style split slider, and leaves pinpoint feedback.

## Key Features

- **Photo-Style Before / After Split Slider**: Drag the vertical handle left/right over any PDF page or PPTX slide to compare the previous draft against the updated version.
- **Multiple Comparison Modes**:
  - **Before / After Slider** (interactive split-screen)
  - **Side-by-Side** (synchronized dual view)
  - **Overlay (Onion-Skin)** (adjustable opacity to catch alignment shifts)
  - **Word-by-Word Text Diff** (highlights added/fixed text in green and removed text in red)
  - **Clean View** (distraction-free reading)
- **PDF & PPTX Upload**: Upload real `.pdf` files (rendered page-by-page via `pdfjs-dist`) and `.pptx` presentations (parsed via `jszip` into slides + extracted text).
- **Pinpoint Review Comments**: Click anywhere on a page/slide to drop numbered pins, tag requests (`Correction`, `Formatting`, `Content`, `Design`), and approve pages.
- **One-Click "Copy Open Feedback for AI"**: Exports all unresolved comments with page numbers into a clean checklist ready to paste into an AI assistant.
- **Role Switcher**: Toggle between **Priya (Reviewer)** and **Rishabh + AI (Editor)** to resolve comments and log version changelogs.
- **GitHub Pages Ready**: Includes `.github/workflows/deploy.yml` for automatic static deployment on push, plus an optional local companion server (`npm run dev:full`) for disk persistence and one-click `Push to GitHub`.

## Quick Start

```bash
npm install
npm run dev        # Frontend only (uses browser localStorage)
# OR
npm run dev:full   # Frontend + local companion server (saves to data/workspace.json)
```

## Keyboard Shortcuts

- `←` / `→`: Previous / Next page or slide
- `Esc`: Exit pin placement mode
