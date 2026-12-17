# Idrishis Word

**Create. Edit. Format. Anywhere.**

Idrishis Word is a responsive, offline-capable Progressive Web App (PWA) word processor built with React, TypeScript, Tailwind CSS, Tiptap, and Express.

## Key Capabilities

- **Document Management Dashboard:** Create blank documents, start from 12 customizable templates, search documents, star favorites, duplicate, rename, manage Trash, and export files.
- **Rich-Text Word Processor:** Ribbon interface (`File`, `Home`, `Insert`, `Layout`, `References`, `Review`, `View`, `Help`) powered by Tiptap with editable tables, resizable images, custom styles, format painter, page breaks, text boxes, shapes, headers/footers, page numbers, footnotes/endnotes, citations/bibliography, comments, track changes, find & replace, ruler, and navigation outline.
- **Multi-Format Compatibility:**
  - **DOCX:** Import via Mammoth.js and export via `docx` preserving paragraphs, headings, lists, inline styles, tables, margins, headers/footers, and page numbers.
  - **PDF:** Direct PDF download (`html2canvas-pro` + `jsPDF`) and native browser Print / Print Preview (`@media print`).
  - **HTML & TXT:** Sanitized import (`DOMPurify`) and clean export.
  - **ODT:** OpenDocument Text import & export via `JSZip` (preserves headings, paragraphs, lists, and tables; complex desktop macros/frames are simplified).
- **Offline-First Storage:** Automatic IndexedDB saving with unsaved draft recovery across refreshes.
- **Progressive Web App:** Installable on Android, iOS, Windows, macOS, and Linux with service worker offline caching.
- **Multilingual Voice Commands:** Browser Speech Recognition & Speech Synthesis supporting English, Hindi, and Hinglish commands.
- **Optional Server-Side AI Writing Assistant:** Powered by Gemini (`@google/genai` Interactions API) via `/api/ai/assist` when `GEMINI_API_KEY` is configured on the server. The core word processor operates completely offline without AI.

## Scripts

- `npm run dev` — Start Express + Vite development server on port `3000`
- `npm run build` — Build production client bundle to `dist/`
- `npm run start` — Serve production build with Express
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
