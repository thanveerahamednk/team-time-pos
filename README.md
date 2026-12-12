# TeaTime Restaurant POS

A responsive restaurant POS based on the supplied HTML workflows, with a warm cream, red and orange TeaTime identity and a login screen based on the supplied reference.

## Run locally

Requires Node.js 22+ and npm.

If NVM reports no active Node version, select an installed version first (for example, `nvm use 24.21.0`).

```sh
npm install
npm run dev
```

Open http://localhost:5174. The dev server uses port 5174 and reports an error if it is already occupied. Demo credentials:

- Email: `admin@teatimegroup.com`
- Password: `TeaTime@123`

The demo is local to the device. Local workspaces receive fictional orders, payments, kitchen activity and delivery records once for populated dashboards and tables. Existing records and stock are retained. API workspaces do not receive fictional records. The prefilled email comes from the login reference; the password is a new demo password. It does not sign into the existing TeaTime website. “Remember me” keeps the demo session for seven days; signing out removes it. Without it, reloading requires sign-in again. A cart is saved separately.

## Included workflows

- Menu search and categories; cart quantities; dine-in, takeaway and drive-through orders.
- GST calculation, payment recording, pay-later orders and printable receipts.
- Cashier order search, payment filters and collection of outstanding payments.
- Kitchen workflow: new → preparing → ready → completed. Orders/cashier offers edit/cancel for unpaid New orders and item additions for unpaid Preparing orders. Paid, Ready and Completed orders are locked. Kitchen has status controls only. Cancelled orders remain in history and cannot be collected.
- Stock list, category information, low-stock alerts, supplier requests and receiving actual delivered quantities. Received shipments cannot be counted twice.
- Overview, daily collected sales chart, bestselling items and CSV export of all orders.
- App bar with a live local clock and outlet name; Employees directory with a photo-first table, card view, profiles, and adding team members.
- Employees and Attendance tabs; mark each employee present or absent today and review the previous seven days. Staff and attendance save on this device; no attendance backend is connected.
- Responsive navigation, validated forms, accessible dialogs, notifications and reduced-motion support.

Payments are bookkeeping records. No card charges, UPI transfers, refund handling, tax compliance service or hardware terminal integration is included. The outlet is Muscat and amounts use Omani rial (OMR), with three decimal places. Existing numeric prices are retained without currency conversion.

Orders deduct ingredients using fixed per-serving recipes in `src/lib/recipes.ts`. New unpaid order edits adjust stock by the quantity difference; cancellation restores only recorded deductions. Preparing orders accept additions only. Insufficient stock rejects the whole change. Existing local and native workspaces receive the additional ingredient rows without resetting saved stock or orders. Older orders without recorded deductions do not return invented stock when cancelled.

| Menu item           | Inventory usage per serving                      |
| ------------------- | ------------------------------------------------ |
| Classic Masala Chai | Tea leaves 0.005 kg, milk 0.15 L, sugar 0.01 kg  |
| Cold Coffee         | Coffee base 0.25 L                               |
| Punjabi Samosa      | Samosas 1 pc                                     |
| Paneer Tikka Wrap   | Paneer patties 0.1 pack, tortilla wraps 0.1 pack |
| Masala Fries        | Frozen fries 0.1 bag                             |
| Crispy Burger       | Paneer patties 0.1 pack, buns 0.1 pack           |
| Mango Citrus Cooler | Cooler base 0.2 L                                |
| Chocolate Brownie   | Chocolate brownies 1 pc                          |

Pack/bag recipes assume ten servings per unit. API integrations must supply these ingredient IDs and support the `Cancelled` order status and optional `stockUsage`/`cancelledAt` fields in the snapshot contract. The server must enforce the same stock and order-state rules transactionally; local browser tests do not verify that backend behavior.

## Technology

React + TypeScript, Vite, Capacitor 7, Tailwind CSS 4, shadcn-style source-owned Radix Button/Dialog components, Lucide React, Zustand, TanStack Query, React Hook Form + Zod, React Router, Recharts, Framer Motion, Axios and Socket.IO client. Capacitor Preferences stores local preferences/cart; the Capacitor SQLite plugin stores the native workspace snapshot. Browser demonstrations use localStorage for the workspace snapshot. No customer or staff account backend is bundled.

## Shared UI components

Every workspace screen uses the same compact visual system in `src/common-ui.css`. The supplied MUI examples have been adapted to the existing Tailwind/shadcn stack.

- `components/common/Workspace.tsx`: screen toolbars, summary cards, panel headers, tabs, search fields, and empty states.
- `components/common/Filters.tsx`: combined filter menus and date controls.
- `components/table/DataTable.tsx`: typed TanStack Table with sorting, sticky headers and action columns, resizing, drag or keyboard column reordering, visibility controls, loading/empty states, CSV export, and browser printing of the current page.
- `components/table/EnhancedPagination.tsx`: shared first/previous/numbered/next/last navigation, row counts, and page sizes including All.

Inventory, shipments, cashier, recent dashboard orders, and the report listing all use `DataTable`. Column visibility, order, width, and page size are remembered separately for each table through Capacitor Preferences. Use a stable `id`, typed `DataColumn<T>[]`, and a stable unique `getRowId` when adding another listing. Pass `showToolbar={false}` and `showPagination={false}` for a compact dashboard preview. Sticky data columns are unpinned on narrow screens so they do not cover horizontally scrollable content.

## Verification

```sh
npm run build
npm test
npx playwright test
```

The browser suite uses an installed Google Chrome browser. Test screenshots are saved under `artifacts/`.

## Installable web app (PWA)

The production build includes an install manifest, TeaTime launch icons, and an offline service worker. To try installation locally:

```sh
npm run build
npm run preview
```

Open `http://localhost:4173` in Chrome or Edge and choose the browser's **Install app** action. The installed app opens in its own window. On iPhone/iPad, open the hosted site in Safari and use **Share → Add to Home Screen**. Browser and OS support determine the exact installation controls. Windows PowerShell can use `npm.cmd` for these commands.

For deployment, upload the contents of `dist/` to an HTTPS static host at the domain root. Configure SPA rewrites for application routes such as `/pos` and `/employees`; serve `/sw.js`, `/manifest.webmanifest`, `/icons/*` and other asset files directly. Serve `sw.js`, `index.html` and the manifest with revalidation (`Cache-Control: no-cache`); hashed `/assets/*` can use immutable caching. A plain HTTP LAN address does not provide the secure context required for PWA installation; localhost is suitable for local testing.

On Vercel, import the Git repository with this directory as the project root and use Node 22 or newer. The included `vercel.json` selects Vite, builds with `npm run build`, publishes `dist`, handles direct application links, and configures PWA file revalidation. Deploy, open the HTTPS deployment URL in Chrome or Edge, and choose **Install app**. If using a backend, set `VITE_API_URL` (and optional `VITE_SOCKET_URL`) in Vercel before building; the backend must allow the deployed origin. Vercel hosts this frontend; it does not add a shared database or synchronize local device data.

After an initial online visit finishes caching, the app's screens, local fonts, menu images and employee portraits can load offline, including routes not previously opened. Local mode can read and save orders/stock/attendance offline. API authentication and API data still require connectivity; API responses are not cached and no offline synchronization queue is added. Installing the PWA does not synchronize data between devices. Clearing browser site data also removes its local saved workspace.

New versions wait until the user chooses **Reload** in the update notice; **Later** leaves the current screen in place. Browser PWA registration is disabled during `npm run dev` and inside Capacitor native apps. Use preview or HTTPS hosting to test the service worker.

```sh
npm run test:pwa
npm run pwa:icons
```

`test:pwa` builds and runs the production-only installability, offline persistence and update tests on port 4173. The ordinary Playwright suite excludes these tests and continues to use Vite development on port 5174. `pwa:icons` regenerates the committed launch icons from `public/favicon.svg` using the installed Google Chrome.

## Mobile builds

```sh
npm run build
npx cap add android
npx cap sync android
npm run cap:android
```

For iOS, use macOS with Xcode, then `npx cap add ios`, `npx cap sync ios`, and `npm run cap:ios`. Android Studio/SDK and Xcode must be installed separately. Native platform folders are generated locally and ignored by Git. Native assets are bundled for offline local demo use. Native apps use their bundled assets; the browser PWA service worker does not register in Capacitor.

Push notification permission and registration are exposed through the notification dialog. Real delivery requires APNs/FCM configuration and device token registration on your backend. Configure the native capabilities and credentials before shipping. See the [official push notification setup](https://capacitorjs.com/docs/v7/apis/push-notifications) and [SQLite documentation](https://github.com/capacitor-community/sqlite).

## Connect your backend

Copy `.env.example` to `.env` and provide `VITE_API_URL` and optionally `VITE_SOCKET_URL`. Restart Vite after changing them. With an API URL, demo authentication and local-only reads are disabled.

Expected API contract:

| Endpoint                     | Request / response                                         |
| ---------------------------- | ---------------------------------------------------------- |
| `POST /auth/login`           | `{ email, password, remember }` → `{ email, name, token }` |
| `POST /auth/forgot-password` | `{ email }` → success                                      |
| `GET /pos/snapshot`          | A `Snapshot` matching `src/types.ts`                       |
| `PUT /pos/snapshot`          | Updated `Snapshot` → success                               |
| `POST /devices`              | `{ token, platform }` → success                            |

Axios attaches a bearer token. Socket.IO authenticates with `{ token }`; events `orders:updated` and `inventory:updated` invalidate TanStack Query data. Server mutations must enforce authorization, validation and concurrency/version checks. The snapshot endpoint is an integration scaffold; a production backend should expose transactional order/payment/inventory endpoints. In API mode, writes require server acknowledgment; offline synchronization, conflict resolution and retry queues are not implemented. Preferences is not a secure token vault: replace remembered bearer-token persistence with platform secure storage or your authentication provider before production. Native build, notification delivery and backend behavior require their respective external services and have not been verified by the browser tests.

Visual generation and image sources are recorded in [asset notes](docs/asset-notes.md).
