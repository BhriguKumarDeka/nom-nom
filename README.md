<div align="center">
  <img src="./public/icons/nomnomlogo.svg" alt="nom-nom mascot" width="96" height="96" />
  <h1>nom-nom</h1>
  <p><strong>Your little everyday shopping buddy.</strong></p>
  <p>
    A lightweight, mobile-first, hand-drawn grocery shopping PWA built with React, Tailwind CSS, Dexie.js, Motion, and Hugeicons.
  </p>
</div>

---

> *Don't build a grocery management platform. Build the fastest, cutest way to remember what you need to buy.*

## Why nom-nom?

**nom-nom** keeps your grocery list clean, airy, and full of charm—no accounts, no cluttered fields, and no cloud setup. Open the app, add what you need in seconds, check items off with playful hand-drawn strikethroughs (even offline), and move on with your day.

## Features

- **Hand-Drawn Cute Design System**: Organic wobbly borders, tactile pastel buttons, alternating two-tone wobbly strikethrough strokes on completed items, and an animated wobbly voice waveform.
- **Effortless Gesture-First List**:
  - **Tap** an item to toggle its hand-drawn strikethrough.
  - **Double tap** an item to edit or remove it.
  - **Swipe right** on an item to delete it right away.
  - **Hold** an item to drag and reorder your list.
  - Full keyboard accessibility (`Enter`/`Space`, `E`/`F2`, `Delete`, `Alt + ArrowUp/ArrowDown`).
- **Focused Minimal Canvas**: No category or quantity clutter on the list—just your items, a compact count badge (`remaining/total`) at the top-right of the list start, and thumb-friendly floating **Mic** & **`+`** buttons at the bottom-right.
- **Logo-Triggered Sidebar**: Tap the **nom-nom** mascot logo to slide out **My Lists**, quick pastel **Theme** swatches, and **Settings**.
- **4 Pastel Color Themes**:
  - **Cabbage & Berry** (Fresh lime & rosy pink — default)
  - **Sakura & Butter** (Blossom pink & warm honey)
  - **Lavender & Mint** (Dreamy lilac & cool mint)
  - **Peach & Sky** (Sunlit apricot & powder blue)
- **Voice Input Overlay**: Tap the mic button to open a soft pastel listening overlay with animated hand-drawn waveforms and an editable transcript confirmation step.
- **Offline-First & Installable PWA**: Local persistence in **IndexedDB** via **Dexie.js**, bundled fonts, optimized mood illustrations (`public/moods/`), and Workbox precaching via `vite-plugin-pwa`.
- **JSON Backup & Restore**: Export and validate/import all lists, items, and theme preferences locally.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling & Motion**: Tailwind CSS v4, Motion (`motion/react`), CSS Custom Property Theme System
- **Icons**: `@hugeicons/react` & `@hugeicons/core-free-icons`
- **Typography**: DM Sans & Fredoka (bundled via `@fontsource`)
- **Local Persistence**: IndexedDB via Dexie.js
- **PWA**: `vite-plugin-pwa` (Workbox service worker & web app manifest)
- **Testing**: Vitest, React Testing Library, `fake-indexeddb`

## Getting Started

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Run unit & UI test suite
pnpm test

# Type-check and build production PWA bundle
pnpm build
```

## Project Layout

```text
nom-nom/
├── public/
│   ├── icons/                   # nomnomlogo.svg + generated PWA PNG icons (180, 192, 512, maskable)
│   └── moods/                   # Mascot mood artwork (happy & sad)
├── src/
│   ├── design-system/           # Theme tokens, Hugeicons wrapper, hand-drawn SVG components
│   ├── components/              # InteractiveGroceryItem, SidebarDrawer, VoiceOverlay, QuickAdd & Settings sheets
│   ├── db/                      # Dexie database schema (v2), liveQuery hook, and groceryStore
│   ├── hooks/                   # Voice input (Web Speech API) and PWA install/online hooks
│   ├── screens/                 # Minimalist ShoppingListScreen
│   ├── types/                   # TypeScript domain models
│   ├── utils/                   # JSON backup validation
│   ├── App.tsx                  # Root state, theme wiring, and overlays
│   └── main.tsx                 # Entry point & service worker registration
├── index.html
├── vercel.json                  # SPA routing & PWA service worker headers
└── vite.config.ts               # Vite, Tailwind CSS, Vitest & VitePWA configuration
```

## Deployment

Configured for **Vercel** via [vercel.json](./vercel.json) with proper cache headers for `/sw.js` and `/manifest.webmanifest`.

---

<div align="center">
  <sub>Build small. Polish deeply. Happy grocery shopping!</sub>
</div>
