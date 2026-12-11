<div align="center">
  <img src="./public/favicon.svg" alt="nom-nom mascot" width="88" height="88" />
  <h1>nom-nom</h1>
  <p><strong>Your little everyday shopping buddy.</strong></p>
  <p>
    A lightweight, mobile-first, offline-ready grocery shopping list PWA built with React, Tailwind CSS, Dexie.js, and Motion.
  </p>
</div>

---

> *Don't build a grocery management platform. Build the fastest, cutest way to remember what you need to buy.*

## Why nom-nom?

**nom-nom** is designed to feel like a calm, friendly companion for everyday grocery runs—no accounts, no cloud setup, and no clutter. Open the app, add what you need in seconds, check items off while shopping (even without internet), and get on with your day.

## Features

- **Fast Quick-Add**: Add grocery items in one tap with optional quantity and unit fields (`2 litres`, `6 pcs`, `1 loaf`) and duplicate-tap protection.
- **Smart Categories**: Automatically suggests grocery aisles (`Fruits & Vegetables`, `Dairy`, `Bakery`, `Meat & Seafood`, `Snacks`, `Beverages`, `Household`, `Other`) with manual overrides anytime.
- **Multiple Shopping Lists**: Create, switch, rename, and delete separate lists on the **My Lists** screen while always keeping a usable active list.
- **Purchased Tracking**: Check off items into a collapsible **Purchased** section with live progress bars and confirmation-protected **Clear completed**.
- **Voice Input (Progressive Enhancement)**: Capture item names via the browser Web Speech API with a clear listening state, editable transcript review, and text input always ready as a fallback.
- **Local-First & Offline PWA**: Stored locally in **IndexedDB** via **Dexie.js**, paired with a **Workbox** service worker (`vite-plugin-pwa`) and bundled fonts for reliable offline use and home-screen installation.
- **JSON Backup & Restore**: Export all lists, items, and preferences as JSON, and validate backups before importing.
- **Accessible & Motion-Respectful**: Keyboard navigation, visible focus states, screen-reader live announcements, comfortable mobile touch targets, and system/app reduced-motion support.

## App Structure

**nom-nom** focuses on three primary screens supported by lightweight bottom sheets:

1. **Shopping List** — Active list switcher, progress bar, quick-add & voice input, category-grouped items, and collapsible purchased section.
2. **My Lists** — Overview of all shopping lists with item counts, progress bars, and quick list actions.
3. **Settings** — Appearance preferences, default category configuration, JSON export/import, data reset, and PWA installation guide.

## Color Palette

| Token | Hex | Role |
|---|---|---|
| Cream | `#FFF9EF` | Main background |
| Surface | `#FFFCF7` | Cards and sheets |
| Butter | `#FFE49A` | Primary accent |
| Tomato | `#F28B72` | Secondary & alert accent |
| Sage | `#B9D4AE` | Purchased & success states |
| Lavender | `#D8CCF2` | Subtle playful highlights |
| Cocoa | `#493C35` | Primary text |
| Border | `#EFE6DA` | Dividers and borders |

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling & Animation**: Tailwind CSS v4, Motion, Lucide Icons
- **Typography**: DM Sans & Fredoka (bundled locally via `@fontsource`)
- **Local Persistence**: IndexedDB via Dexie.js
- **PWA**: `vite-plugin-pwa` (Workbox service worker & web app manifest)
- **Testing**: Vitest, React Testing Library, `fake-indexeddb`

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 10+

### Installation & Local Development

```bash
# Install dependencies
pnpm install

# Start the development server
pnpm dev
```

### Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start Vite development server |
| `pnpm build` | Run TypeScript check (`tsc -b`) and build the production PWA bundle |
| `pnpm preview` | Preview the production build locally |
| `pnpm test` | Run unit and UI integration tests with Vitest |

## Project Layout

```text
nom-nom/
├── public/
│   ├── favicon.svg              # Vector mascot icon
│   └── icons/                   # PWA PNG icons (180, 192, 512)
├── src/
│   ├── components/              # AppShell, BottomSheet, ConfirmSheet, Item/List sheets, SVGs
│   ├── data/                    # Category definitions and keyword auto-categorizer
│   ├── db/                      # Dexie database schema, liveQuery hook, and groceryStore
│   ├── hooks/                   # Voice input (Web Speech API) and PWA install/online hooks
│   ├── screens/                 # ShoppingListScreen, MyListsScreen, SettingsScreen
│   ├── types/                   # TypeScript domain models
│   ├── utils/                   # JSON backup validation
│   ├── App.tsx                  # Root application state & screen navigation
│   └── main.tsx                 # Entry point & service worker registration
├── index.html
├── vercel.json                  # SPA routing & PWA service worker headers
└── vite.config.ts               # Vite, Tailwind CSS, Vitest & VitePWA configuration
```

## Deployment

Configured for zero-config static deployment on **Vercel** with [vercel.json](./vercel.json) preserving `/sw.js`, `/workbox-*.js`, and `/manifest.webmanifest` headers alongside SPA fallback routing.

---

<div align="center">
  <sub>Build small. Polish deeply. Happy grocery shopping!</sub>
</div>
