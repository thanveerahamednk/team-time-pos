# TeaTime POS: project and reuse guide

## Work with focused context

- Read this guide once, then open only the files relevant to the task. Start with scoped `rg -n` searches and read matching regions. Avoid dumping entire stylesheets, lockfiles, generated bundles, screenshots, or image data into context.
- Check `git status --short` before editing. Preserve existing user work, including related changes already in progress. Do not reset unrelated files.
- Reuse the components below instead of adding a new UI framework, table, form library, state system, or toast system.
- Use `README.md` for setup/backend/platform details and `docs/asset-notes.md` for assets. Read these when relevant rather than loading all documentation for every small task.
- Run checks relevant to changed behavior. Broaden tests after shared changes or failures; avoid repeatedly rerunning passing checks without new evidence. Tests should verify behavior, not repeat trivial markup or styling.
- Update this guide when architecture, routes, shared components, storage, or development commands change. Keep it a navigation map rather than a source-code dump.

## Project and development

This is a **single-outlet restaurant POS**, currently Mumbai Central. Shared outlet identity is `OUTLET` in `src/config.ts`. Employee screens intentionally have no outlet column, outlet filter, or other outlet names.

Stack: React 19, TypeScript, Vite 6, Tailwind 4, source-owned Radix/shadcn-style Button/Dialog, Lucide, Zustand, TanStack Query/Table, React Hook Form + Zod, Recharts, Framer Motion, Axios, Socket.IO, Capacitor 7.

Requires Node 22+ and npm. Run from repository root:

```sh
npm install
npm run dev
npm run build
npm test
npx playwright test
npm run format:check
```

- Vite usually serves `http://localhost:5173`; `npm run preview` serves the production build.
- On Windows, use `npm.cmd` / `npx.cmd` if PowerShell blocks `.ps1` launchers. Check `node --version`; a version manager may have no active runtime. Activate an installed version or use its executable directly. Do not change global execution policy for this repository.
- `npm run build` checks TypeScript then builds with Vite. Isolated type check: `node node_modules/typescript/bin/tsc -b`.
- Unit tests: `src/**/*.test.ts`, configured in `vitest.config.ts`.
- Browser tests: `e2e/`, configured in `playwright.config.ts`. They require installed Google Chrome, start/reuse Vite on port 5173, and write screenshots under ignored `artifacts/`.
- Generated/ignored: `node_modules/`, `dist/`, `artifacts/`, `test-results/`, `.npm-cache/`, `*.tsbuildinfo`, native `android/` and `ios/`. Do not edit generated output as source.

## Where to look

| Area                                                  | Files / routes                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------- |
| Startup, restore session, providers, stylesheet order | `src/main.tsx`                                                      |
| Protected routes, lazy pages, global toast            | `src/App.tsx`                                                       |
| App bar, outlet name, sidebar, profile, notifications | `src/components/Shell.tsx`, `src/components/AppbarClock.tsx`        |
| Login                                                 | `/login`, `src/pages/Login.tsx`, `src/login.css`                    |
| Menu, cart, checkout, receipt                         | `/pos`, `src/pages/POS.tsx`                                         |
| Cashier and order listing                             | `/orders`, `Orders` in `src/pages/Orders.tsx`                       |
| Kitchen                                               | `/kitchen`, `Kitchen` in the same file                              |
| Stock and supplier requests/receiving                 | `/inventory`, `src/pages/Inventory.tsx`                             |
| Employees directory and profiles                      | `/employees`, `src/pages/Employees.tsx`, `src/employees.css`        |
| Today's attendance and seven-day history              | `/employees?tab=attendance`, same page                              |
| Dashboard and sales reports                           | `/overview`, `/reports`, `src/pages/Dashboard.tsx` (`reports` prop) |
| POS/inventory types and initial data                  | `src/types.ts`, `src/data.ts`                                       |
| Order/payment/receiving rules                         | `src/lib/domain.ts` and its unit tests                              |
| Workspace queries/mutations                           | `src/lib/queries.ts`                                                |
| Workspace local storage                               | `src/lib/storage.ts`                                                |
| Employee schema, seed data, attendance/dates/storage  | `src/lib/employees.ts` and its unit tests                           |
| Authentication, API, realtime, push                   | `src/lib/api.ts`                                                    |
| Session, cart, toast                                  | `src/store.ts`                                                      |

Check `App.tsx` for aliases (`/cashier`, `/manager`, `/`) before changing redirects or navigation. No backend server is bundled.

## Reusable components

Paths below are relative to `src/`.

| Component            | Location and use                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`             | `components/ui/button.tsx`; `default`, `outline`, `ghost` variants; default/`sm`/`icon` sizes; use `asChild` for links                           |
| `Dialog`             | `components/ui/dialog.tsx`; controlled `open`/`onOpenChange`, title, description, children; accessible Radix modal and close button              |
| `SummaryCards`       | `components/common/Workspace.tsx`; metrics with label, value, detail, Lucide icon, tone                                                          |
| `PanelHeader`        | Same file; compact section title, optional icon, trailing controls                                                                               |
| `SearchField`        | Same file; controlled value/change, accessible label, optional shortcut hint, forwarded input ref                                                |
| `SectionTabs`        | Same file; grouped controlled filters used in POS/inventory/cashier/kitchen                                                                      |
| `EmptyState`         | Same file; icon/title/description/actions                                                                                                        |
| `FilterMenu`         | `components/common/Filters.tsx`; select fields, active indicator, reset, outside-click/Escape dismissal                                          |
| `DateControl`        | Same file; local date input, Today label, shared outlined control style                                                                          |
| `DataTable<T>`       | `components/table/DataTable.tsx`; sorting, resizing, reorder, visibility, CSV, print, search, filters, actions, pagination, empty/loading states |
| `EnhancedPagination` | `components/table/EnhancedPagination.tsx`; page sizes, count, first/previous/numbered/next/last controls                                         |
| `Brand`              | `components/Brand.tsx`; full login or compact app-bar branding                                                                                   |

### Table conventions

- Use stable unique `id`, meaningful accessible `label`, typed `DataColumn<T>[]`, and stable unique `getRowId`.
- Supply `search`, `filters`, `actions`, and `emptyMessage` props. Put primary actions in the existing toolbar rather than adding a separate title row.
- Column metadata supports `align`, `sticky`, `exportValue`. Plain accessors provide meaningful sorting/export. Disable irrelevant sorting for photo/action columns.
- Preferences persist order, visibility, widths, and page size separately per table ID; do not share an ID across unrelated listings.
- Normal listings belong in `.panel.listing-panel`. Dashboard previews use `compact`, `showToolbar={false}`, `showPagination={false}`.
- Keep horizontal scrolling inside the table container. Preserve existing mobile sticky-column behavior and printing styles.

## Styling and user decisions to preserve

- Stylesheet order: `styles.css` (base/forms), `workspace.css` (shell/dashboard), `common-ui.css` (shared UI), `login.css`, `listing-layout.css`. Employee styles load with the employee screen.
- Use local DM Sans/DM Serif Display (`src/fonts.css`), Lucide icons, compact spacing, white surfaces, fine borders, cream backgrounds, red/orange accents. Scope screen-specific changes instead of changing global selectors for one page.
- Visible top page-title rows were removed for space. Keep accessible `h1.sr-only` headings; do not restore POS/cashier/inventory/kitchen title rows.
- Dashboard Filters, Export, and Date live in one white bordered card; their individual outlines and heights match.
- Sidebar starts as a compact rail. Expanded desktop navigation closes on outside click, Escape, and navigation. Mobile has a backdrop.
- App bar retains local live time, outlet name, Refresh, Notifications, and profile portrait. The extra account icon and app-bar attendance button were intentionally removed. Profile opens account details.
- Do not show demo/sample/local-workspace labels or explanatory footers in product screens. Documentation can explain local/demo boundaries honestly.
- Employees/Attendance tabs use compact pale pill tabs with a solid red selected tab. Preserve tab/panel semantics and keyboard navigation.
- Listings use the available viewport height with a scrolling table body and compact pagination. Selected pagination uses theme red. The global workspace footer is removed.
- Sales reports intentionally omits Recent orders, Sales mix, Stock alerts, and Hourly order volume; these remain on Dashboard. Report controls, metrics, order report, and top sellers remain.
- Login matches the supplied split-card design: 980×530 card centered at 1366×768, stacked on smaller screens, local tea/restaurant artwork, working email/password/Remember me/reset flow.

## State and persistence

- Local demo mode is `!import.meta.env.VITE_API_URL`; no `.env` is required. Credentials: `admin@teatimegroup.com` / `TeaTime@123`. Do not expose implementation labels throughout the UI.
- `useStore` holds current session/cart/toast. Use `notify(message)` for feedback. Zustand persistence stores only cart, not the current session.
- Remembered session: Capacitor Preferences key `teatime-remembered-session`, seven-day expiry, removed on logout. Without Remember me, reload requires login.
- Workspace query key `['snapshot']`: use `useSnapshot`/`useUpdateSnapshot`. Serialize writes, calculate from current data, wait for persistence, then update cache. Do not mutate cached objects directly.
- `Snapshot` contains inventory/shipments/orders. Browser workspace key: `teatime-data-v1` in localStorage. Native workspace: SQLite database `teatime`, `app_state` table. Preserve both paths.
- Employees query key `['employees']`: local Capacitor Preferences key `teatime-employees-v1`, separate from POS Snapshot. It currently has no API integration.
- Staff seed creates ten fictional records and the previous seven completed days of history once, then persists them. Today starts unmarked; new employees have no invented history.
- Attendance shape: employee ID → local `YYYY-MM-DD` → `{ status: 'Present' | 'Absent', markedAt: ISO timestamp, markedBy }`. Correcting today's status must preserve other dates/employees. Success appears only after saving.
- Reuse `localDay` and `previousWeek`. Attendance day keys use local calendar dates; do not use `toISOString().slice(0, 10)` for these. ISO UTC strings are correct for timestamps. Midnight rollover updates today/history without erasing records.
- Both staff tabs share role/search filters and data. Attendance tab is in the URL so reload preserves selection. Validate new employee fields and unique email/ID.
- Preferences web storage has `CapacitorStorage.` prefix. Other keys: `teatime-session` (cart), `teatime-table-{id}` (listing settings).
- Refresh invalidates workspace and employees queries. Logout clears query cache but leaves saved restaurant/staff data on the device.

## Backend and mobile boundaries

- `.env.example` provides `VITE_API_URL` and optional `VITE_SOCKET_URL`. Restart Vite after changing environment. API mode disables demo authentication/local-only reads.
- Existing API: `POST /auth/login`, `POST /auth/forgot-password`, `GET/PUT /pos/snapshot`, `POST /devices`; contracts are in README. Do not invent employee endpoints without a backend contract.
- Axios attaches bearer auth; Socket.IO `orders:updated`/`inventory:updated` invalidate workspace queries.
- Payments are bookkeeping records, not card/UPI charges. Recipe-based ingredient consumption, production tax services, offline sync/conflict resolution, and transactional production endpoints are not implemented.
- Capacitor config: `capacitor.config.ts`; `npm run cap:sync` builds and syncs. Android Studio/Xcode and push delivery credentials are external requirements. Browser tests do not validate native behavior.

## Assets and verification map

- Runtime assets stay local under `public/images/`. Employee JPG portraits have `avatar.svg` fallback. Their names/contact information are fictional.
- Download helpers: `scripts/download-assets.mjs`, `scripts/download-employee-avatars.mjs`. Do not rerun asset downloads for unrelated UI work. Provenance: `docs/asset-notes.md`.
- Login background is `public/images/login-background.png`; older `teatime-login.png` is retained. No runtime external image dependency is needed.
- Browser suites: `pos.spec.ts` (auth/orders/payments/inventory/mobile/reports), `dashboard.spec.ts` (filters/sidebar/profile), `tables.spec.ts` (shared table), `attendance.spec.ts` (clock, staff, persistence, corrections, midnight, failed writes, views/mobile).
- Business changes need meaningful unit checks for dates/history/calculations. Shared shell/table/auth changes warrant relevant browser checks. Check desktop and narrow mobile layouts for UI changes.
- Final reports should state what changed, checks actually run, and real limitations. Do not claim backend/native verification from local browser tests.
