# LeetCode Visualizer (monorepo)

This repo contains two front-end apps:

- `leetcode-visualizer/` — the main LeetCode Visualizer (Next.js App Router)
- `subarray-product-_-k-visualizer/` — a smaller reference visualizer (Vite + React)

## Quick start

### 1) Main app: `leetcode-visualizer`

```bash
cd leetcode-visualizer
npm install
npm run dev
```

- Dev server: http://localhost:3000
- Useful scripts:
  - `npm run typecheck`
  - `npm test`
  - `npm run build`

### 2) Reference app: `subarray-product-_-k-visualizer`

```bash
cd subarray-product-_-k-visualizer
npm install
npm run dev
```

- Vite dev server prints the URL in the terminal (usually http://localhost:5173)

## What this project does

Main features in `leetcode-visualizer/`:

- Local-first notebook: per-category (type) problem list with add/rename/delete + persistence
- In-browser Python execution/tracing + step-by-step playback
- Optional Supabase:
  - Share a run via a link (`/share/[id]`)
  - Backup/restore your notebook to your account (cloud sync)

## Optional: Supabase setup (for sharing + cloud notebook)

The app runs fully without Supabase. If you want cloud features:

1) Create a Supabase project
2) Apply schema in `leetcode-visualizer/supabase/schema.sql`
3) Set env vars for the Next.js app:

```bash
# leetcode-visualizer/.env.local
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

Then start the app normally.

## Versioning / change tracking

Engineers typically track “what changed” in 3 layers:

- **Git commits**: every change is recorded with a message.
- **Tags / Releases** (recommended): mark stable points like `v0.1.0`.
- **CHANGELOG.md**: human-friendly summary of changes per release.

See `CHANGELOG.md` at the repo root.
