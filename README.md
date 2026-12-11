# Kruti Dev 010 to Unicode Hindi Font Converter

A fast, offline-ready, bidirectional **Kruti Dev 010 ↔ Unicode (Mangal / Devanagari)** Hindi font converter built with React, TypeScript, Tailwind CSS, and Vite PWA.

## Features

- **Real-Time Bidirectional Conversion**
  - Converts **Kruti Dev 010 → Unicode (Devanagari)** and **Unicode → Kruti Dev 010** live as you type or paste.
  - Handles complex Devanagari conjuncts, matra reordering (`ि` / `f`), reph (`र्` / `Z`), half-letters, nukta characters, and Devanagari numerals.
  - Bundled `Kruti Dev 010` font (`public/fonts/KrutiDev010.ttf`) for accurate legacy rendering alongside `Noto Sans Devanagari` / `Poppins` for Unicode.
- **Large-Document Performance**
  - Chunked conversion engine with automatic Web Worker offloading for large texts (`> 8,000` characters) and graceful main-thread fallback so typing stays responsive.
- **Resizable Dual-Pane Workbench**
  - Draggable split-pane divider (with keyboard arrow/Home support and double-click or toolbar button to reset to 50/50).
  - Full-pane expand/focus toggle for either editor (`Escape` restores split view).
  - Toggleable synchronized proportional scrolling between the Kruti Dev and Unicode panes.
- **Undo / Redo & Saved History Drawer**
  - Multi-step Undo/Redo history with smart typing coalescing and `Ctrl/Cmd+Z` / `Ctrl/Cmd+Y` (`Ctrl/Cmd+Shift+Z`) shortcuts.
  - Auto-saved current draft persisted locally in `localStorage`.
  - Slide-over **History** drawer storing up to 15 deduplicated drafts (auto-recorded on copy, clear, download, or upload, plus manual **Save current**, restore, delete, and clear-all actions).
- **Clipboard & Text File Support**
  - One-click **Paste**, **Copy**, and **Clear** buttons on each pane with clipboard permission fallback hints (`Ctrl+V` / `⌘V`).
  - **Upload `.txt`** (strips UTF-8 BOM automatically) and **Download `.txt`** (exports UTF-8 with BOM for Unicode files).
- **Typography & Theme Customization**
  - Synchronized optical font-size stepping (`A-` / `A+`) across both scripts.
  - **4 Color Palettes** (*Forest Sage*, *Sovereign Blue*, *Heritage Plum*, *Golden Ochre*) plus **Light / Dark mode**, persisted across sessions.
- **Offline-Ready Progressive Web App (PWA)**
  - Precaches the app shell and bundled `KrutiDev010.ttf` font via Workbox for full offline usage.
  - Built-in install button for Chromium browsers and Safari **Add to Home Screen** guide for iOS/iPadOS.

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

The development server runs at `http://localhost:3000`.

## Testing & Type Checking

```bash
# Run unit tests (conversion parity, history, drafts, themes, workbench)
npx tsx --test src/utils/*.test.ts

# Type-check with TypeScript
npm run lint

# Build production bundle
npm run build
```

## GitHub Pages Deployment

This repository is preconfigured for automated deployment to **GitHub Pages**:

1. `vite.config.ts` sets `base: './'` so all bundled assets, fonts, and PWA files resolve cleanly under any repository subpath.
2. `.github/workflows/deploy.yml` builds the project on every push to `main` (or manual workflow dispatch) using `npm install --legacy-peer-deps` and deploys `./dist` via `actions/deploy-pages@v4`.
3. In your GitHub repository, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
