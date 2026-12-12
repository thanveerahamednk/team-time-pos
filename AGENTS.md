# TeaTime POS: project and reuse guide

## Work with focused context

- Read this guide once, then open only the files relevant to the task. Start with scoped `rg -n` searches and read matching regions. Avoid dumping entire stylesheets, lockfiles, generated bundles, screenshots, or image data into context.
- Check `git status --short` before editing. Preserve existing user work, including related changes already in progress. Do not reset unrelated files.
- Reuse the components below instead of adding a new UI framework, table, form library, state system, or toast system.
- Use `README.md` for setup/backend/platform details and `docs/asset-notes.md` for assets. Read these when relevant rather than loading all documentation for every small task.
- Run checks relevant to changed behavior. Broaden tests after shared changes or failures; avoid repeatedly rerunning passing checks without new evidence. Tests should verify behavior, not repeat trivial markup or styling.
- Update this guide when architecture, routes, shared components, storage, or development commands change. Keep it a navigation map rather than a source-code dump.

## Project and development

This is a **single-outlet restaurant POS**, currently Muscat. Shared outlet identity is `OUTLET` in `src/config.ts`. Currency is `CURRENCY` in the same file: Omani rial (OMR), displayed and calculated to three decimal places. Existing numeric prices are retained without exchange-rate conversion. Employee screens intentionally have no outlet column, outlet filter, or other outlet names.

Stack: React 19, TypeScript, Vite 6, Tailwind 4, source-owned Radix/shadcn-style Button/Dialog, Lucide, Zustand, TanStack Query/Table, React Hook Form + Zod, Recharts, Framer Motion, Axios, Socket.IO, Capacitor 7.

Requires Node 22+ and npm. Run from repository root:

```sh
npm install
npm run dev
npm run build
npm test
npx playwright test
npm run format:check
npm run test:pwa
npm run pwa:icons
```

- Vite serves `http://localhost:5174` with strict port selection; `npm run preview` serves the production build.
- On Windows, use `npm.cmd` / `npx.cmd` if PowerShell blocks `.ps1` launchers. Check `node --version`; a version manager may have no active runtime. Activate an installed version or use its executable directly. Do not change global execution policy for this repository.
- `npm run build` checks TypeScript then builds with Vite. Isolated type check: `node node_modules/typescript/bin/tsc -b`.
- Unit tests: `src/**/*.test.ts`, configured in `vitest.config.ts`.
- Browser tests: `e2e/`, configured in `playwright.config.ts`. They require installed Google Chrome, start/reuse Vite on port 5174, and write screenshots under ignored `artifacts/`.
- Production PWA tests: `e2e/pwa/`, configured separately in `playwright.pwa.config.ts`; `npm run test:pwa` builds and serves preview on port 4173. The ordinary browser suite excludes these tests.
- Generated/ignored: `node_modules/`, `dist/`, `artifacts/`, `test-results/`, `.npm-cache/`, `*.tsbuildinfo`, native `android/` and `ios/`. Do not edit generated output as source.

## Where to look

| Area                                                  | Files / routes                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| Startup, restore session, providers, stylesheet order | `src/main.tsx`                                                            |
| PWA manifest, offline asset cache and update notice   | `vite.config.ts`, `src/components/PwaUpdateNotice.tsx`, `src/pwa.d.ts`    |
| Protected routes, lazy pages, global toast            | `src/App.tsx`                                                             |
| App bar, outlet name, sidebar, profile, notifications | `src/components/Shell.tsx`, `src/components/AppbarClock.tsx`              |
| Login                                                 | `/login`, `src/pages/Login.tsx`, `src/login.css`                          |
| POS overview, filters, order submission               | `/pos`, `src/pages/POS.tsx`                                               |
| Menu, bill, quantity keypad and payment review        | `src/components/pos/` (SaleMenu, CurrentOrder, QuantityEditor, Checkout)  |
| Cashier and order listing                             | `/orders`, `Orders` in `src/pages/Orders.tsx`                             |
| Kitchen                                               | `/kitchen`, `Kitchen` in the same file                                    |
| Stock and supplier requests/receiving                 | `/inventory`, `src/pages/Inventory.tsx`                                   |
| Employees directory and profiles                      | `/employees`, `src/pages/Employees.tsx`, `src/employees.css`              |
| Today's attendance and seven-day history              | `/employees?tab=attendance`, same page                                    |
| Dashboard                                             | `/overview`, `src/pages/Dashboard.tsx`                                    |
| Sales reports (tabbed, `?tab=`)                       | `/reports`, `src/pages/Reports.tsx`; calculations in `src/lib/reports.ts` |
| POS/inventory types and initial data                  | `src/types.ts`, `src/data.ts`                                             |
| Order/payment/receiving rules                         | `src/lib/domain.ts` and its unit tests                                    |
| Recipe quantities and ingredient seed stock           | `src/lib/recipes.ts`; per serving in inventory stocking units             |
| Edit/add/cancel order dialogs                         | `src/components/OrderChanges.tsx`, used by cashier only                   |
| Workspace queries/mutations                           | `src/lib/queries.ts`                                                      |
| Workspace local storage                               | `src/lib/storage.ts`                                                      |
| Employee schema, seed data, attendance/dates/storage  | `src/lib/employees.ts` and its unit tests                                 |
| Shared employees query and local midnight updates     | `src/lib/staff-queries.ts`, used by Employees and Dashboard               |
| Authentication, API, realtime, push                   | `src/lib/api.ts`                                                          |
| Session, cart, toast                                  | `src/store.ts`                                                            |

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
| `SectionTabs`        | Same file; grouped controlled filters/tabs with optional count and Lucide icon, used in POS/inventory/cashier/kitchen/reports                    |
| `EmptyState`         | Same file; icon/title/description/actions                                                                                                        |
| `FilterMenu`         | `components/common/Filters.tsx`; select fields, active indicator, reset, outside-click/Escape dismissal                                          |
| `DateControl`        | Same file; local date input, Today label, shared outlined control style                                                                          |
| `DateRangeControl`   | Same file; one range button opening presets plus From/To pickers with Apply; swaps reversed ranges                                               |
| `DataTable<T>`       | `components/table/DataTable.tsx`; sorting, resizing, reorder, visibility, CSV, print, search, filters, actions, pagination, empty/loading states |
| `EnhancedPagination` | `components/table/EnhancedPagination.tsx`; page sizes, count, first/previous/numbered/next/last controls                                         |
| `Brand`              | `components/Brand.tsx`; full login or compact app-bar branding                                                                                   |

### Table conventions

- Use stable unique `id`, meaningful accessible `label`, typed `DataColumn<T>[]`, and stable unique `getRowId`.
- Supply `search`, `filters`, `actions`, and `emptyMessage` props. Put primary actions in the existing toolbar rather than adding a separate title row.
- `toolbarTitle` can place a section heading beside the existing Columns/reset/More actions (used by Order report).
- Column metadata supports `align`, `sticky`, `exportValue`. Plain accessors provide meaningful sorting/export. Disable irrelevant sorting for photo/action columns.
- Preferences persist order, visibility, widths, and page size separately per table ID; do not share an ID across unrelated listings.
- Normal listings belong in `.panel.listing-panel`. Dashboard previews use `compact`, `showToolbar={false}`, `showPagination={false}`.
- Keep horizontal scrolling inside the table container. Preserve existing mobile sticky-column behavior and printing styles.

## Styling and user decisions to preserve

- Stylesheet order: `styles.css` (base/forms), `workspace.css` (shell/dashboard), `common-ui.css` (shared UI), `login.css`, `listing-layout.css`, `theme.css`. Employee styles and `pos.css` load with their screens. The keypad and checkout have scoped styles in `src/components/pos/`.
- Use local DM Sans/DM Serif Display (`src/fonts.css`), Lucide icons, compact spacing, white surfaces, fine borders, cream backgrounds, red/orange accents. Scope screen-specific changes instead of changing global selectors for one page.
- Screen headings show compact operating figures. Dashboard and Reports share the reference-inspired visual theme.
- Dashboard Filters, Export, and Date live in one white bordered card; their individual outlines and heights match.
- Desktop screens use horizontal navigation and offer help and sign out through Profile. Mobile navigation has a backdrop and closes on outside click, Escape, or navigation.
- App bar retains local live time, outlet name, Refresh, Notifications, and profile portrait. The extra account icon and app-bar attendance button were intentionally removed. Profile opens account details.
- Do not show demo/sample/local-workspace labels or explanatory footers in product screens. Documentation can explain local/demo boundaries honestly.
- All `.common-tabs` (POS categories, table toolbars, Employees/Attendance, Reports) match the app bar navigation: white rounded bar, pill buttons, dark selected pill, peach count badges. Inside panels/toolbars the bar uses the cream background. Preserve tab/panel semantics and keyboard navigation.
- Attendance date range and history legend live in the table search/filter toolbar.
- Employee and attendance lists show the portrait inside the Employee column beside the name/ID; there is no separate Photo column.
- Listings use the available viewport height with a scrolling table body and compact pagination. Selected pagination uses theme red. The global workspace footer is removed.
- POS fills the viewport with separate menu and bill scroll areas and a payment bar. List and grid share one cart. Desktop quick picks rank items by quantity in non-cancelled orders, breaking ties in menu order. Tapping a quantity opens a keypad for 1–999. Shared section tabs hide scrollbars while retaining horizontal scrolling.
- The menu header links to all orders beside Search. Unpaid New orders support edit/cancel; unpaid Preparing orders only accept additions. Paid, Ready, Completed and Cancelled orders cannot be edited. Cancelled orders remain visible in cashier/kitchen history and are excluded from active counts and payments due.
- Order changes are offered only in Orders/cashier. Kitchen shows preparation status controls without edit/cancel/add actions. Dashboard has an Employees card with total headcount and today's marked Present/Absent counts; unmarked staff are not counted as absent, and sales filters do not alter attendance counts.
- Workspace toolbar search, filters, date, view toggles, and action controls share the 32px `--control-height` token.
- Sales reports intentionally omits Recent orders, Sales mix, Stock alerts, and Hourly order volume; these remain on Dashboard. Top selling items appears only on Dashboard.
- Reports has one shared header (Filters, date range defaulting to the last 7 days, Export, summary cards) and tabs Orders, Daily sales, Items, Categories, Payments, Cancellations; only the table changes per tab. Each tab has its own table ID. Export downloads the active tab. Sales tabs exclude Cancelled orders; Cancellations ignores the payment filter. Ranges use local days and cap at 92 days.
- Login matches the supplied split-card design: 980×530 card centered at 1366×768, stacked on smaller screens, local tea/restaurant artwork, working email/password/Remember me/reset flow.

## State and persistence

- `src/lib/demo.ts` adds 48 fictional orders and eight delivery records once to local workspaces, retaining existing records and stock. Browser marker `teatime-demo-seeded-v1` prevents re-seeding. `populateReportHistory` separately adds deterministic `TT-HIST-` completed/cancelled orders for the 30 days before today (never today, no stock deduction) behind marker `teatime-demo-seeded-v2`; empty-fixture browser tests set both markers. Staff records and past attendance are seeded separately. API snapshots are never seeded.

- Local demo mode is `!import.meta.env.VITE_API_URL`; no `.env` is required. Credentials: `admin@teatimegroup.com` / `TeaTime@123`. Do not expose implementation labels throughout the UI.
- `useStore` holds current session/cart/toast. Use `notify(message)` for feedback. Zustand persistence stores only cart, not the current session.
- Startup explicitly hydrates the persisted cart before restoring the remembered session, so login persistence cannot overwrite a still-loading cart during a PWA update/reload.
- Remembered session: Capacitor Preferences key `teatime-remembered-session`, seven-day expiry, removed on logout. Without Remember me, reload requires login.
- Workspace query key `['snapshot']`: use `useSnapshot`/`useUpdateSnapshot`. Serialize writes, calculate from current data, wait for persistence, then update cache. Do not mutate cached objects directly.
- `Snapshot` contains inventory/shipments/orders. Browser workspace key: `teatime-data-v1` in localStorage. Native workspace: SQLite database `teatime`, `app_state` table. Preserve both paths.
- Order writes use domain helpers: recipe stock is deducted once on placement; edits apply only the difference; cancelling a New unpaid order restores its recorded `stockUsage`. Existing saved orders without `stockUsage` never invent stock returns. `upgradeSnapshot` adds missing recipe ingredients to existing local/native inventory while preserving quantities and orders.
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
- Payments are bookkeeping records, not card/UPI charges. Recipe consumption uses fixed local mappings in `src/lib/recipes.ts`; production tax services, offline sync/conflict resolution, and transactional production endpoints are not implemented. API snapshot integrations must support Cancelled status, optional stockUsage/cancelledAt fields and the recipe ingredient IDs.
- Capacitor config: `capacitor.config.ts`; `npm run cap:sync` builds and syncs. Android Studio/Xcode and push delivery credentials are external requirements. Browser tests do not validate native behavior.
- Production browser builds are installable PWAs. `vite-plugin-pwa` generates the manifest and precaches the app's built JS/CSS and local images/fonts. Only known app navigation routes receive the cached shell; API/auth responses are not cached. API mode still requires connectivity and has no offline write queue. Updates wait for the user to choose Reload; no automatic reload interrupts the current screen. Registration is disabled in Vite dev and Capacitor native apps.
- PWA hosting requires HTTPS (localhost works for testing), root deployment, SPA rewrites, and revalidation for sw.js/index.html/manifest.webmanifest. Installation does not synchronize data between devices. Setup and browser installation steps are in README.
- `vercel.json` configures the Vite build/output, SPA rewrites, and PWA file revalidation for Vercel. API hosting and shared data storage remain separate.

## Assets and verification map

- Runtime assets stay local under `public/images/`. Employee JPG portraits have `avatar.svg` fallback. Their names/contact information are fictional.
- PWA icons live in `public/icons/`; regenerate with `npm run pwa:icons` from the existing favicon, without external downloads.
- Download helpers: `scripts/download-assets.mjs`, `scripts/download-employee-avatars.mjs`. Do not rerun asset downloads for unrelated UI work. Provenance: `docs/asset-notes.md`.
- Login background is `public/images/login-background.png`; older `teatime-login.png` is retained. No runtime external image dependency is needed.
- Browser suites: `pos.spec.ts` (auth/orders/payments/inventory/mobile/reports), `dashboard.spec.ts` (filters/sidebar/profile), `tables.spec.ts` (shared table), `reports.spec.ts` (report tabs, shared filters, date range, export, mobile), `demo.spec.ts` (seeded records), `attendance.spec.ts` (clock, staff, persistence, corrections, midnight, failed writes, views/mobile).
- `pos-layout.spec.ts` checks independent menu/bill scrolling. `pos-quantity.spec.ts` covers keypad input, quick picks, menu views and payment review. `order-changes.spec.ts` covers edit/cancel/add-only rules, stock deductions/restores, paid locks, shortages and failed writes.
- Business changes need meaningful unit checks for dates/history/calculations. Shared shell/table/auth changes warrant relevant browser checks. Check desktop and narrow mobile layouts for UI changes.
- Final reports should state what changed, checks actually run, and real limitations. Do not claim backend/native verification from local browser tests.
