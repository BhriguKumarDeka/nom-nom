<div align="center">
  <img src="./public/icons/nomnom-logo.png" alt="nom-nom mascot" width="104" height="104" />
  <h1>nom-nom</h1>
  <p><strong>Lettuce organize — your little everyday shopping buddy.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111827" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Offline-PWA-9CE965?style=flat-square" alt="Offline PWA" />
    <img src="https://img.shields.io/badge/Storage-IndexedDB-F4D5DD?style=flat-square" alt="IndexedDB via Dexie.js" />
    <img src="https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  </p>

  <p>
    A fast, mobile-first, hand-drawn grocery list PWA built for quick captures, playful gestures, and effortless offline shopping trips—no accounts, no clutter.
  </p>
</div>

---

## Highlights

- **Notion-Style Inline Capture** — Tap **`+`** to type straight into the list and press `Enter` to flow smoothly from one item to the next.
- **Hand-Drawn Design System** — Wobbly organic button borders, tactile spring physics, animated voice waveforms, and alternating two-tone wobbly strikethroughs when items are checked off.
- **Zero-Lag Optimistic Sync** — Every tap, swipe, and drag updates the UI instantaneously and persists locally to **IndexedDB** via **Dexie.js**.
- **Ordered or Unordered Lists** — Switch any list between clean minimal lines and numbered steps (`1.`, `2.`, `3.`) from the **`•••`** menu.
- **Star & Pin Lists** — Keep your go-to grocery lists pinned right at the top of the sidebar.
- **Voice Input Overlay** — Speak items into a pastel listening wave overlay with an editable transcript review before adding.
- **Offline-Ready & Installable PWA** — Bundled fonts, optimized mood illustrations, and Workbox precaching so your lists work anywhere—even in supermarket dead zones.
- **JSON Backup & Restore** — Export your lists anytime and validate backups cleanly before importing.

## Gesture Guide

| Gesture | Action | Keyboard Equivalent |
|---|---|---|
| **Tap** | Toggle wobbly strikethrough | `Enter` or `Space` |
| **Hold** | Inline rename item in place | `E` or `F2` |
| **Swipe Right** | Delete item immediately | `Delete` / `Backspace` |
| **`•••` → Reorder** | Move items up or down | `Alt + ArrowUp` / `Alt + ArrowDown` |

## Pastel Themes

Switch themes anytime from the logo sidebar or Settings:

| Theme | Primary Pastel | Secondary Pastel | Vibe |
|---|---|---|---|
| **Cabbage & Berry** *(Default)* | `#CAFA9E` Lime | `#F4D5DD` Berry Pink | Crisp & playful |
| **Sakura & Butter** | `#FAD9E5` Blossom | `#FCEBB6` Honey | Soft & warm |
| **Lavender & Mint** | `#E5DCFA` Lilac | `#CEF3E2` Mint | Calm & airy |
| **Peach & Sky** | `#FDE0CC` Apricot | `#D6ECFA` Powder Blue | Bright & sunny |

## Tech Stack

- **Core**: React 19, TypeScript, Vite
- **UI & Motion**: Tailwind CSS v4, Motion (`motion/react`), CSS Custom Property Theme System
- **Icons**: `@hugeicons/react` & `@hugeicons/core-free-icons`
- **Fonts**: Fredoka (Google Fonts + bundled locally via `@fontsource/fredoka`)
- **Database**: IndexedDB via Dexie.js (`v2` schema with custom `sortOrder`, `isOrdered`, and `isPinned`)
- **PWA**: `vite-plugin-pwa` (Workbox service worker & web app manifest)
- **Testing**: Vitest, React Testing Library, `fake-indexeddb`

## Getting Started

```bash
# 1. Install dependencies
pnpm install

# 2. Start the development server
pnpm dev

# 3. Run the unit & UI test suite
pnpm test

# 4. Build the production PWA bundle
pnpm build
```

## Project Structure

```text
nom-nom/
├── public/
│   ├── icons/                   # nomnom-logo.png, nomnom-icon.png + PWA PNG icons (180, 192, 512, maskable)
│   └── moods/                   # Mascot mood artwork (happy & sad)
├── src/
│   ├── design-system/           # Theme tokens, Hugeicons wrapper, hand-drawn SVG components
│   ├── components/              # InteractiveGroceryItem, SidebarDrawer, VoiceOverlay, Settings & sheets
│   ├── db/                      # Dexie schema (v2) and fast transactional groceryStore
│   ├── hooks/                   # Voice input (Web Speech API) and PWA install/online hooks
│   ├── screens/                 # Minimalist ShoppingListScreen
│   ├── types/                   # TypeScript domain models
│   ├── utils/                   # Strict JSON backup validator
│   ├── App.tsx                  # Optimistic state container, theme sync, and overlays
│   └── main.tsx                 # Entry point & service worker registration
├── index.html
├── vercel.json                  # SPA routing & PWA cache headers
└── vite.config.ts               # Vite, Tailwind CSS, Vitest & VitePWA configuration
```

---

<div align="center">
  <sub>Designed by Bhrigu · Built for everyday grocery runs</sub>
</div>
