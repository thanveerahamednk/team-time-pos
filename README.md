# TeaTime Restaurant POS

A responsive restaurant POS based on the supplied HTML workflows, with a warm cream, red and orange TeaTime identity and a login screen based on the supplied reference.

## Run locally

Requires Node.js 22+ and npm.

If NVM reports no active Node version, select an installed version first (for example, `nvm use 24.21.0`).

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Demo credentials:

- Email: `admin@teatimegroup.com`
- Password: `TeaTime@123`

The demo is local to the device. The prefilled email comes from the login reference; the password is a new demo password. It does not sign into the existing TeaTime website. “Remember me” keeps the demo session for seven days; signing out removes it. Without it, reloading requires sign-in again. A cart is saved separately.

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

## Mobile builds

```sh
npm run build
npx cap add android
npx cap sync android
npm run cap:android
```

For iOS, use macOS with Xcode, then `npx cap add ios`, `npx cap sync ios`, and `npm run cap:ios`. Android Studio/SDK and Xcode must be installed separately. Native platform folders are generated locally and ignored by Git. Native assets are bundled for offline local demo use. Browser offline app-shell caching is not configured; browser data survives reloads but an initial page load requires the dev/hosting server.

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
