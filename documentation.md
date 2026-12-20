# Upgrade — Application Baseline

## Product summary
Upgrade is an offline‑first, installable (PWA) Angular app for logging strength, isometric, flexibility and skill training. Users manage their own exercise library, run workout sessions (exercises → sets → notes), capture progress photos from short videos and measure joint angles on them, and back up / restore all data as a ZIP file. All data lives on the device: an SQLite database (WASM, persisted in OPFS) plus image files in OPFS. There is no backend, sync or auth.

## Navigation
- Bottom tab bar (`src/app/ui/tab-bar`): **Home** (`/home`), **Exercises** (`/exercises`), **Start** (`/session/new`, highlighted), **More** (`/more`).
- Top toolbar (`src/app/ui/layout`): install‑update button (when available) and a Home shortcut.
- Exercise card titles in sessions link to the exercise view (`/exercises/:id`).

## Routing (`src/app/app.routes.ts`)
- `''` → redirects to `/home`.
- `/home` → `HomePage` (eager) — monthly session calendar.
- `/session/new` → `SessionEditor` (`data.isNew = true`) — creates and edits a new session.
- `/session/edit` → `SessionEditor` (`data.isNew = false`) — edits the session put into `SessionStateHolder`; guarded (`canActivate`) so it only opens when a session is held.
- `/session/:date` → `SessionPage` — read view of all sessions for a date (`YYYY-MM-DD`).
- `/exercises` → `ExercisesPage` — exercise library list + search dropdown.
- `/exercises/new` → `ExerciseEditor` (create).
- `/exercises/edit/:id` → `ExerciseEditor` (edit).
- `/exercises/:id` → `ExerciseView` — exercise details, history, progress gallery.
- `/backup` → `BackupPage` — export/import data.
- `/more` → `MorePage` — storage usage (quota) and link to Backup.

All routes except Home are lazy‑loaded (`loadComponent`). Route params/data bind to component inputs (`withComponentInputBinding`).

## Feature inventory
- Home
  - Monthly calendar (`session-calendar`) with month navigation and per‑day session indicators; clicking a day opens `/session/:date`.
- Exercise library (`src/app/library`)
  - List of exercises with search/selection dropdown (`exercise-dropdown`, `exercises-list`) and a "Create Exercise" button.
  - Create / edit exercise (signal forms, `@angular/forms/signals`):
    - `name` (required, unique case‑insensitively — "Exercise already exists").
    - `unitsOfMeasurement` (at least one set type), `isFavourite`, `status` (`active` / `archived`), `type` (`strength`, `isometric`, `flexibility`, `skill`).
  - Exercise view: details (units, status, type chips), history of exercise logs (`ExerciseLogSummary`), progress gallery of captured images/measurements.
  - Delete vs. archive (`ExerciseRemover`): exercises never performed are permanently deleted; exercises with history are archived. Archived exercises are hidden from the session exercise picker.
  - Each exercise exposes `stats.lastPerformedAt` / `lastPerformedHoursAgo` (computed from the latest `exercise_log.created_at`).
- Sessions (`src/app/session`)
  - Start a session (`/session/new`): a session is created and persisted immediately (`CreateSessionCommand`).
  - Add exercises via a full‑screen picker (`add-exercises`): only active exercises not already in the session; token search (accent/punctuation‑insensitive), sort by name or "last done", grouping by first letter or by recency buckets (This week, This month, 1–2 months, 2–4 months, Over 4 months, Never done) with "overdue" highlighting; favourites are shown.
  - Exercise card actions: capture progress (video camera), edit note, delete exercise (with confirmation; the last remaining exercise cannot be deleted).
  - Sets: add / edit / delete / copy (`upsert-set`, `set-form`, `set-actions`). New set form is pre‑filled with the last set from the 5 most recent logs of that exercise, otherwise defaults with the exercise's first unit of measurement.
  - Edit session start / finish time (`edit-time`), in‑session timer (`timer`).
  - Complete session (sets `finishedAt`, displays duration). Sessions on `/session/:date` are displayed read‑only; changes go through the header menu **Edit**.
  - Session header menu: **Edit** (re‑opens a past session in `/session/edit`) and **Delete** (with confirmation).
  - Daily view (`/session/:date`) lists sessions of that day (`session-list`, `session-view`).
  - Persistence is immediate: each command handler writes to its repository; `SessionStore` cache is refreshed when the editor is destroyed.
- Progress capture & angle measurement (`src/app/session/components/media`)
  - Full‑screen dialog (`MeasureProgress`) with steps: `record` (camera via `Recorder`) → `crop-video` (`VideoEditor`) → `pick-frame` (`FramePicker` / `VideoFrameCapturer`) → optionally `measure` (`PoseMeasureEditor`).
  - Either save the frame as an image, or tap 3 points (start, vertex, end) to compute an angle (degrees, rounded); points are stored normalized to image size.
  - `CaptureProgressCommand` stores `media` row + JPEG file (`<exerciseId>-<mediaId>.jpeg` in OPFS) and optional `angle_measurement` with landmarks (normalized points).
  - Images can be downloaded (`DownloadImageCommand`) and are shown in the progress gallery / via `image-renderer`.
- Backup (`src/app/backup`)
  - Export: ZIP (fflate) containing `upgradedb.sqlite3` (DB export) and `images/<exerciseId>-<mediaId>.jpeg`; saved via `showSaveFilePicker` as `upgrade-backup-<date>.zip`.
  - Import: pick ZIP via `showOpenFilePicker`, replace the SQLite DB (`OpfsDb.importDb`), restore images that do not yet exist.
  - Requires File System Access API support (Chromium‑based browsers).
- More page: storage usage / quota in MB (`navigator.storage.estimate`), link to Backup.
- PWA: Angular service worker (`ngsw-config.json`, enabled in production); `InstallUpdate` shows a reload button when a new version is ready.

## Data model (`src/app/domain`)
- `Session` (class): `id`, `startedAt` (`Temporal.Instant`), `finishedAt | null`, `exerciseLogs`, `exerciseIds`; immutable‑style helpers (`addExerciseLog(s)`, `removeExerciseLog`, `addSet`, `updateSet`, `removeSet`, `setExerciseNotes`, `clone`), getters `isoDate`, `dayOfMonth`, `isEmpty`.
- `ExerciseLog` (class): `id`, `sessionId`, `exerciseId`, `index`, `sets`, `notes`, `createdAt`; `hasAllEqualSets`, `cloneSetAtIndex`, etc.
- `ExerciseSet` (union, `type` + `data`):
  - `bodyweight`: `reps`.
  - `weight`: `reps`, `weight`.
  - `iso`: `duration`, optional `weight`.
  - `duration` ("Long Practice"): `duration`.
  - Base: `id?`, `exerciseLogId`, `exerciseId`, `index`. Labels in `SetType` enum; helpers `compare-set.ts`, `format-set.ts`.
- `Exercise` (interface): `id`, `name`, `unitsOfMeasurement: ExerciseSetType[] | null`, `isFavourite`, `status: 'active' | 'archived'`, `type: ExerciseType`, `stats`. `UpsertExercisePayload` is the persisted subset.
- `ExerciseMedia`: `id`, `exerciseId`, `exerciseLogId`, `size` (width/height), `mimeType` (`image/jpeg`).
- `AngleMeasurement`: `id`, `mediaId`, `exerciseLogId`, `angle`, `landmarks` (`Landmark` = `Point`).
- Enums: `ExerciseType` (+ labels), `SetType`, `Status`.

## Storage and persistence
- SQLite via `@sqlite.org/sqlite-wasm`, running in a Web Worker (`src/app/sql.worker.ts`), persisted in OPFS at `/upgradedb.sqlite3`; `PRAGMA foreign_keys = ON`.
- `Database` service (`src/app/infrastructure/database.ts`) proxies requests to the worker over `postMessage`: `queryMany`, `queryOne`, `execute`, `executeMany` (transaction), `executeBatch` (transaction), `export`, `import`. Named params are passed as objects (keys are prefixed with `:` automatically).
- Migrations: `src/app/changelog.sql`, split by `-- @changeset N` markers; applied in a transaction on startup, tracked in `schema_version`. Add new changes as a new numbered changeset at the end — never edit existing ones.
- Tables (current): `session` (`id`, `started_at`, `finished_at`), `exercise` (`id`, `name` unique, `units_of_measurement` JSON, `is_favourite`, `status`, `type`), `exercise_log` (`id`, `exercise_id`, `session_id`, `notes`, `log_index`, `created_at`), `exercise_set` (`id`, `set_index`, `exercise_log_id`, `type`, `data` JSON; unique `(exercise_log_id, set_index)`), `media`, `angle_measurement`. Deleting a session cascades to logs, sets, media and measurements; exercises referenced by logs are protected (`on delete restrict`).
- Repositories (`src/app/persistence/repository`, extend `Repository`): `SessionRepository`, `ExerciseLogRepository`, `SetRepository`, `LibraryRepository`, `MediaRepository`, `AngleMeasurementRepository`.
- Zod schemas (`src/app/persistence/schema`) validate rows on read; mappers (`src/app/persistence/mapper`) convert rows ↔ domain models.
- Image files: OPFS root via `FileService` (`persist`, `get`, `getMany`, `exists`, `checkQuota`).
- Time: Temporal (`@js-temporal/polyfill`); `DateHelper` uses the fixed timezone `Europe/Warsaw` and rounds instants to seconds.

## Architecture and code organization
- CQRS‑style routing (`src/app/common/routers`):
  - `CommandBus.dispatch(command)` → handler implementing `CommandHandler` (`appliesTo()` + `handle()`), registered in `src/app/session/commands/command-handler.provider.ts`.
  - `QueryBus.execute(query)` → `QueryHandler` (`appliesTo()` + `query()`), registered in `src/app/session/queries/query-handler.provider.ts`.
  - Commands: `create-session`, `delete-session`, `complete-session`, `patch-started-at`, `patch-finished-at`, `add-exercise`, `delete-exercise`, `edit-exercise-note`, `create-set`, `update-set`, `delete-set`, `copy-set`, `capture-progress`, `download-image`.
  - Queries: `find-sessions-by-date`, `find-exercise-logs-by-exercise-id`, `find-media-and-measurements-by-exercise-log-id`, `get-initial-set-for-exercise-id`.
- State (`@ngrx/signals`, `providedIn: 'root'`):
  - `LibraryStore` (`src/app/store/library.store.ts`): exercises loaded from DB on init; `activeExercises`, `archivedExercises`, `exerciseById`, `existsByName`, `saveExercise`, `updateExercise`, `deleteExercise`.
  - `SessionStore` (`src/app/store/session/session.store.ts`): `activeDate`, sessions cached by date (loaded via `FindSessionsByDateQuery`) and by month/year (calendar); `updateCache`, `delete`.
  - `SessionStateHolder` (`src/app/session/store`): the session currently being edited.
- Folders (`src/app`, TS path aliases in `tsconfig.json`):
  - `backup` (`@backup`), `common` (`@common`: buses, `DialogService`, `EventService`, `FileService`, `ZipService`, helpers), `domain` (`@domain`), `form` (`@form`: `exercises-control`), `home` (`@home`), `infrastructure` (`@infrastructure`: DB worker client), `library` (`@library`), `persistence` (`@persistence`), `session` (`@session`), `store` (`@store`), `ui` (`@ui`: layout, content, tab bar, loader, confirm, icon button, lozenge, more page, install update, pipes `exerciseName`, `printHours`, `replace`).
  - `src/test` (`@test`): fixtures, mocks, harness/test‑bed utils.
- Components are standalone, use signals, `input()`/`output()`, `inject()`, native control flow; Material icons use the `material-symbols-outlined` font set.

## Tech stack
- Angular 22 (standalone, signals, signal forms, service worker), Angular Material + CDK.
- State: `@ngrx/signals`.
- DB: `@sqlite.org/sqlite-wasm` (OPFS) in a Web Worker; Zod 4 for validation.
- Utilities: `fflate` (ZIP), `nanoid` (IDs), RxJS 7, `@js-temporal/polyfill`.
- TypeScript 6 (strict), Prettier.
- Unit tests: Vitest + jsdom (`npm test` / `ng test`), coverage via `@vitest/coverage-v8`.
- E2E: Playwright (`npm run e2e`; `e2e/` with page objects in `e2e/pages`, specs in `e2e/specs`).
- Deployment: Vercel (`vercel.json`).

## Extensibility notes
- New persisted data: add a new `-- @changeset N` to `changelog.sql`, a Zod schema, a mapper and a repository method.
- New behavior on sessions: add a command/query class + handler and register it in the corresponding provider; dispatch via `CommandBus` / `QueryBus`.
- New pages: add a lazy `loadComponent` route in `app.routes.ts` and, if needed, an entry in the tab bar or More page.
- Use `data-testid` attributes for elements targeted by tests.

## Known constraints / assumptions
- Data is local only (no sync, no auth); backup/restore is manual via ZIP.
- Requires OPFS and (for backup) File System Access API support.
- Timezone is fixed to `Europe/Warsaw` regardless of user locale.
- Session‑level notes are not supported (notes exist per exercise log only).

---
Last updated: 2026-12-20
