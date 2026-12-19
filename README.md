# Hometrack Billing

Quotation and billing desktop app. Next.js (App Router) + TypeScript, CSS Modules, Manrope.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build, the same one Vercel runs
```

## What it does
- **Dashboard** with follow-ups, recent quotations and bills, revenue.
- **Quotation** and **Billing**: lists open each document in a popup. Create, edit, record payments, print receipts.
- **Reports** with CSV export and printable A4 reports.
- **Settings**: admin profile (top bar name, role, photo), business details, brand images, PDF layout, terms, bank details, backup and restore.
- **Search** in the top bar (press Ctrl K): finds quotations and bills by number, customer, phone, email or item.

## Structure
- `src/app` routes and root layout. `/quotation/<id>` and `/billing/<id>` forward to the list popup.
- `src/components/layout` app shell (Sidebar, Topbar, GlobalSearch)
- `src/components/ui` reusable primitives
- `src/features/<name>` feature modules (components, styles)
- `src/services` data access. Currently localStorage; swap for Firebase here only
- `src/hooks`, `src/lib`, `src/types`, `src/config`, `src/data` (demo seed)
- `src/styles/tokens.css` design tokens (colors, radius, spacing)

## Data
Everything is stored in the browser's localStorage under `hometrack:quotations`, `hometrack:invoices` and `hometrack:settings`. Demo data is seeded on first load; clear the keys in DevTools (or use Settings > Your data) to start over. Each visitor and each browser has its own copy. There is no login.

## Deploying to Vercel
Import the repo; the defaults (Next.js, `npm run build`) are correct. No environment variables are needed.
# hometrack-demo
