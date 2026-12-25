# PRICELY — source snapshot (v32)

The built bundle at the repo root (`index.html` on `main`) is generated from this source tree.

## Rebuild
```
npm ci            # or npm install
npm test          # 120 tests, vitest
npx tsc --noEmit  # typecheck
npm run build:single   # -> dist-single/index.html (single self-contained file)
```
`npm run build:single` inlines CSS, JS and fonts into one HTML file, which is what gets uploaded
to the repo root and deployed by Vercel. See `DEPLOY.md` for the deploy steps and gotchas.

## Layout
- `src/engine/` pure, tested pricing engine (pricing, market gate, fx, quote, advisor)
- `src/data/` local persistence, backup/restore, csv import-export
- `src/pages/` screens; `src/ui/`, `src/brand/` shared UI and brand tokens
- `src/i18n/` ar/en dictionary
- `tools/` verification harness (playwright scripts + seed fixtures), not part of the app
- `supabase/schema.sql` drafted backend schema, not wired to anything yet

## Notes
- No backend, no API keys, no env vars: all data lives in the browser's localStorage.
- Fonts are vendored under `src/assets/fonts/`.
