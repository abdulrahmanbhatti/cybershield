# CyberShield Frontend

React + Vite + Tailwind CSS frontend for the CyberShield university project.

## Run
```bash
npm install
npm run dev
```
Open http://localhost:5173 — API calls to `/api` are proxied to the Flask backend at `http://127.0.0.1:5000` (start the backend first).

## Build
```bash
npm run build
```

## Structure
- `src/pages/` — public, auth, tools, user and admin pages
- `src/layouts/layouts.jsx` — public header/footer, user & admin sidebars
- `src/components/common.jsx` — shared UI (cards, alerts, dialogs, toasts helpers)
- `src/context/AuthContext.jsx` — auth, theme (dark/light) and toast providers
- `src/services/api.js` — Axios instance with JWT bearer token + 401 handling
- `src/utils/` — helpers and the shared tools list
