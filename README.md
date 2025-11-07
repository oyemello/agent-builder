# AI Agent Builder (React Flow + Next.js)

A visual agent builder using React Flow and Next.js. Build and run simple agent chains like:

Start → User Input → Node Name (HTTPS) → ChatGPT → Output → End

It includes:
- Bootstrap UI (Navbar, Offcanvas drawers, form styling)
- Custom HTTPS node (“Node Name”) with axios, JSON auto‑parsing, 30s timeout
- ChatGPT and Gemini nodes
- FRED MCP node (data fetch from FRED)
- MCP Connector scaffold

## Requirements

- Node.js ≥ 18 (recommended: 18.x or 20.x)
- npm ≥ 9

Install packages one of two ways:

- Fast (uses lockfile):

```
npm ci
```

- Or via requirements.txt (explicit versions):

```
npm install $(cat requirements.txt)
```

## Quick Start

1) Clone and install

```
git clone <your-repo-url>
cd <repo-folder>
npm ci
```

2) Configure environment

- Copy `.env.example` to `.env` and fill in values:
  - `OPENAI_API_KEY` (ChatGPT)
  - `GEMINI_API_KEY` (Gemini)
  - `FRED_API_KEY` (FRED MCP)

> Never commit real secrets. Keep `.env` local.

3) Run the dev server

```
npm run dev
```

Open http://localhost:3000/flow

## UI Basics

- Top Navbar
  - Workflow Status (toggle) — must be ON to enable Run Flow
  - View Nodes — opens bottom drawer (Offcanvas) with addable nodes
  - Create Custom Node — adds a new “Node Name” (HTTPS) node to the canvas
  - Run Flow — executes the current graph (disabled until Workflow Status is ON)

- Canvas
  - Drag nodes and connect edges. When Workflow Status is ON, all non‑Output nodes are slightly greyed out for focus; full flow still runs.
  - Start/Output/End cannot be removed and are not in the drawer.

- Inspector (Right Drawer)
  - Opens (Bootstrap Offcanvas) when selecting a node (except Start, End, User Input, Output).
  - Uses Bootstrap cards/rows/forms for clean layout.

## Nodes

- Start / End (fixed)
- User Input
  - Inline text area directly on the node.
- Output
  - Read‑only wrapper on the node that auto‑wraps and scrolls.
- ChatGPT
  - Requires `OPENAI_API_KEY`.
  - Reads `lastHttpsResponse` context from upstream to reason over HTTP data.
- Gemini
  - Requires `GEMINI_API_KEY`.
- FRED MCP
  - Requires `FRED_API_KEY`.
  - Fetches series observations and exposes summary in context.
- Node Name (HTTPS)
  - Inputs: url (https only), method, headers/query/body (JSON)
  - Timeout: 30s; JSON responses auto‑parsed; non‑JSON returned as text
  - “Return result to next node” is ON by default and not shown in the inspector; the node sets `aiOutput/lastOutput` for the next step.

## Google Calendar Example (via Node Name / HTTPS)

List upcoming events:
- URL: `https://www.googleapis.com/calendar/v3/calendars/primary/events`
- Method: GET
- Headers (JSON): `{ "Authorization": "Bearer YOUR_ACCESS_TOKEN" }`
- Query (JSON):
```
{
  "maxResults": 5,
  "singleEvents": true,
  "orderBy": "startTime",
  "timeMin": "2025-01-01T00:00:00Z"
}
```

Notes:
- For all events up to now, use a wide time window and paginate via `nextPageToken`, or run multiple time windows (monthly/quarterly).

## Scripts

- `npm run dev` — start Next.js in dev mode
- `npm run build` — build for production
- `npm start` — run production build

## Styling

- Bootstrap 5 via CDN in `app/layout.js`
- Custom tweaks in `styles/globals.css` (edge thickness, offcanvas sizing, etc.)

## Security & Tips

- Do not commit `.env` with secrets.
- For production, set environment variables via your deployment platform.
- If you need OAuth (e.g., for Google Calendar), add an OAuth flow and token refresh; the HTTPS node accepts headers so you can paste tokens for quick tests.

## Troubleshooting

- If assets (logos) don’t show, confirm the files exist:
  - `SVGS/64px-ChatGPT-Logo.svg.png`
  - `SVGS/64px-Google-gemini-icon.svg.png`
- If the inspector doesn’t open, ensure Bootstrap JS is loading (in `app/layout.js`).
- If flows run but Output is empty, verify the HTTPS node is returning result (it’s on by default) and that ChatGPT runs after it.

## License

Proprietary — internal prototype. Update with your chosen license if publishing.

