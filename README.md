# SoloVTT

A **system-agnostic, offline, installable mobile virtual tabletop** (PWA). A grid, tokens, dice, and drawing tools you drive yourself — no rules engine, no accounts, no server. Everything lives on your device.

## Features

- **Table** — infinite pan/zoom canvas; square **or** hex grid; adjustable cell size; custom board + grid‑line colors.
- **Tokens** — circle/square/pawn shapes, colors, 1×–3× sizes, size‑aware snapping, hand‑set label + fields (e.g. `HP 12`), and optional **token art** cropped to the shape.
- **Drawing** — freehand ink and basic shapes (circle/oval/square/rectangle, outline or filled), with a color + width palette and a stroke eraser.
- **Text labels** — clean typed labels you place, move, and edit.
- **Ruler** — tap‑drag to measure distance in whole cells (square Chebyshev / true hex distance).
- **Dice** — a generic roller (`NdX±M`, `d%`, exploding `!`, keep‑high/low `kh`/`kl`), per‑die breakdown, roll history, and saved quick‑rolls.
- **Turn order** — a manual, reorderable initiative list with a current‑turn marker.
- **AoE templates** — circle / cone / line, drag‑to‑aim with a live preview, sized in cells.
- **Background images** — drop in a map, move/scale it freely.
- **Multiple boards** — create, switch, rename, duplicate, delete; export/import a board or back up everything.
- **Undo/redo** and **offline autosave** (IndexedDB) — your work survives reloads.

## Tech

Vite · React · TypeScript · [Konva](https://konvajs.org/) (react-konva) · Zustand · Dexie (IndexedDB) · Tailwind CSS · vite-plugin-pwa.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build to dist/
npm run preview  # preview the production build
```

## Install as an app

SoloVTT is a PWA. Serve the built `dist/` over HTTPS, open it on your phone, and:

- **Android (Chrome):** use the "Install app" prompt / menu.
- **iOS (Safari):** Share → **Add to Home Screen**.

It then runs standalone and fully offline.

## License

[MIT](./LICENSE) © 2026 Slimbo-Dice
