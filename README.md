# Gym Tracker

A personal, offline-first fitness tracker for your phone: workout logging, a macro and calorie calculator, and a daily weight tracker. All data stays on your device, stored in IndexedDB.

## Setup

Requires Node 20 or newer (built with Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
```

To try it on your phone over Wi-Fi during development:

```bash
npm run dev -- --host   # then open the "Network" URL on your phone
```

## Deploying and installing on your phone

The app deploys to **GitHub Pages** automatically. Every push to `main` runs lint and tests, then builds and publishes the app through `.github/workflows/deploy.yml`.

One-time setup:
1. Create a repository on GitHub and push this project to it.
2. In the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. After the first run finishes, the app is live at `https://<your-username>.github.io/<repo-name>/`.

Install it on your phone:
- **iPhone (Safari):** open the URL, tap **Share → Add to Home Screen**.
- **Android (Chrome):** open the URL, tap **⋮ → Install app** (or **Add to Home screen**).

After the first visit the whole app is cached, so it works offline at the gym. When a new version is deployed, the app shows an **Update** banner instead of reloading mid-workout.

Only the app's code is hosted. Your data never leaves your phone, so export a JSON backup from Settings now and then. Data in the browser tab and in the home-screen app are stored separately on iOS, so log from the installed app.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-check, then build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | `tsc -b` (strict mode, no emit) |
| `npm run lint` | ESLint, where `any` is an error |
| `npm test` | Vitest unit tests, run once |
| `npm run test:watch` | Vitest in watch mode |
| `npx pwa-assets-generator` | Regenerate the app icons from `public/icon.svg` |

Set `BASE_PATH=/sub/path/` when building for a host that serves the app from a sub-path, such as GitHub Pages.

## Architecture

```
src/
  app/            Router (hash-based, lazy-loaded screens), Layout, bottom tab bar, error screen, PWA update prompt
  components/ui/  Design-system pieces: Button, Card, Field, Dialog, SegmentedControl, States, Toast, Icons
  features/       One folder per tab: home, workouts, nutrition, weight, settings
  lib/            Pure calculation logic with unit tests next to each file (*.test.ts)
  data/
    types.ts            Domain models (all stored in metric: kg, cm)
    repositories.ts     Repository interfaces, the only way the UI touches storage
    dexie/              IndexedDB implementation (Dexie) and its tests (fake-indexeddb)
    seed/               Default exercise library
    backup.ts           JSON import validation (zod) and CSV export
    index.ts            Composition root, where the backend is chosen
  hooks/          useLive (subscribes to repository queries), SettingsProvider/useSettings
```

### Key decisions

- **Repository pattern.** UI code imports `repos` from `@/data` and never imports Dexie directly. Each repository returns a `Live<T>`, a minimal observable that the `useLive` hook subscribes to, so screens update automatically when data changes. To move to Supabase, implement the interfaces in `data/repositories.ts` and swap the factory in `data/index.ts`.
- **Metric storage.** Weights are stored in kg and heights in cm. `lib/units.ts` converts only at the display and input boundary, so switching units never rewrites data.
- **Derived data isn't stored.** PRs, estimated 1RM, volume and weekly averages are computed from raw history, so editing a past workout can't leave stale numbers behind.
- **Dates.** Calendar days are stored as local `yyyy-MM-dd` strings. Timestamps are epoch milliseconds. All date handling goes through `date-fns`.
- **Drafts.** An in-progress workout is a `Workout` record with `status: 'draft'`, saved on every change so it survives the app being closed.
- **Split rotation.** The suggested day is based on order, not weekday: it's the day after your last completed day from the active split. Rest days are slots in the rotation, and each calendar day you don't train uses up one upcoming rest slot (`lib/splitRotation.ts`).
- **PR rules.** A set earns a 🏆 when it beats your history before that session on heaviest weight, best estimated 1RM (Epley; a 1-rep set counts at face value), or most reps at a weight you've lifted before. Only the first set in a session that beats a record is flagged, and an exercise's first-ever session never shows PRs (`lib/workoutStats.ts`).
- **Logging.** Sets are prefilled from last session and count once you tick them. Editing a set's weight or reps carries the change down to later unticked sets that still had the old value. When you finish, you choose to save only the ticked sets or to tick everything.
- **Rest timer.** The timer's end time is kept in localStorage so it survives a reload. It vibrates and beeps when rest is over; audio is unlocked on the tap that logs the set, so it works on iOS.
- **PWA.** `vite-plugin-pwa` precaches every screen, and `registerType: 'prompt'` means updates wait for you to tap Update. The app also requests persistent storage so the browser is less likely to evict your data.
- **Backups.** JSON export holds everything. Import is validated with zod and replaces all data in a single transaction, so a bad file can't leave the database half-written. CSV export produces `weights.csv` and `sets.csv` (one row per set).

## Build phases

1. ✅ Foundation: setup, routing, data layer, settings, export/import
2. ✅ Weight tracker: logging, weekly averages, trend and charts
3. ✅ Macro calculator: profile, BMR/TDEE/macros with tests, goal comparison, linked to weight trend
4. ✅ Workout tracker, part 1: exercise library, split builder (presets, drag-and-drop), rotation, logger with autosave
5. ✅ Workout tracker, part 2: history (view/edit/delete), PRs with 🏆 badges, progress charts, rest timer, weekly summary
6. ✅ Polish: Home dashboard, installable offline PWA, code-split screens, error/empty/loading states, accessibility pass, GitHub Pages deploy
