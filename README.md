# MARKETPULSE — Financial Market Analytics Workstation

MARKETPULSE is a multi-asset financial market analytics workstation built with React, TypeScript, Vite, Express, Zustand, and TradingView Lightweight Charts (Apache-2.0). It combines interactive candlestick charting, 21 mathematically verified technical indicators, chart drawing tools, multi-chart layouts, a market screener, sector heatmaps, portfolio monitoring, quantitative risk analytics, price alerts, and a backend-ready data provider architecture.

---

## 1. Project Overview

MARKETPULSE separates **local demonstration usability** from **live market data integration** and **future cloud full-stack persistence**:

- **Level 1 — Working Locally (Zero Paid Services Required):** Starts immediately in clearly labelled `DEMO` mode using deterministic seeded OHLCV generation so every chart, indicator, screener filter, drawing tool, alert evaluator, and portfolio calculation works out of the box in VS Code.
- **Level 2 — Live-Data Ready:** Routes requests through a server-side Express proxy (`/api/market/*`) supporting Twelve Data, Finnhub, Alpha Vantage, and CoinGecko without ever exposing API keys in browser bundles.
- **Level 3 — Full-Stack Ready:** Cleanly abstracts `StorageAdapter` (versioned schema v1), `AuthAdapter`, and `RemoteSyncAdapter` interfaces so Supabase / PostgreSQL persistence and authentication can be wired in without rewriting feature components.

---

## 2. Screenshots

> Replace the placeholders below with screenshots captured from your local deployment (`npm run dev`).

- **Market Overview & Benchmarks:** `[Screenshot placeholder: Overview Dashboard]`
- **Multi-Chart & Indicator Workstation:** `[Screenshot placeholder: 2x2 Chart Layout with RSI & MACD]`
- **Market Screener & Heatmaps:** `[Screenshot placeholder: Screener & Sector Heatmap]`
- **Portfolio & Quantitative Analytics:** `[Screenshot placeholder: Correlation Matrix & Portfolio]`

---

## 3. Feature List

- **Interactive Charting Engine (`lightweight-charts` v5):** Candlestick, Hollow Candlestick, OHLC Bars, Heikin-Ashi, Line, Area, Baseline, Histogram; multi-pane indicator layout; crosshair OHLCV readout; PNG screenshot export; fullscreen mode; 1x1, 2x1, and 2x2 synchronized layouts.
- **21 Technical Indicators:**
  - *Trend:* SMA, EMA, WMA, MACD, Parabolic SAR, ADX (+DI/-DI)
  - *Momentum:* RSI (Wilder), Stochastic (%K/%D), Stochastic RSI, CCI, ROC, Williams %R
  - *Volatility:* Bollinger Bands, ATR, Keltner Channels, Donchian Channels
  - *Volume:* Volume + SMA, OBV, VWAP, Accumulation/Distribution, MFI
- **Drawing & Annotation Tools:** Horizontal line, Vertical line, Trendline, Ray, Rectangle, Parallel Channel, Fibonacci Retracement, Fibonacci Extension, Text Annotation, Price/Percentage Measure tool, lock/hide/delete persistence.
- **Market Overview & Watchlists:** Multi-asset benchmarks, advancers/decliners, volume leaders, sparklines, multi-watchlist CRUD with reordering.
- **Market Screener:** Filter by asset class, sector, exchange, RSI(14), and moving average crossovers (`Price > SMA50`, `SMA50 > SMA200`), sortable columns, and saved presets.
- **Market Heatmaps:** Sector-grouped color-scaled performance tiles with hover metrics.
- **Portfolio & Quantitative Analytics:** Manual position tracking, unrealized P&L, allocation breakdown, normalized multi-asset comparison chart, Pearson log-return correlation matrix, annualized volatility, max drawdown, and approximate Sharpe ratio.
- **Alerts & Intelligence:** Active in-session browser alerts (price, % move, volume, RSI) with notification center, plus Market News and Economic Calendar filters.
- **Themes & Timezones:** Dark-first interface, full Light theme, System preference, Local vs UTC timestamp toggle.

---

## 4. Technology Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Zustand 5, Lucide Icons
- **Charting:** TradingView `lightweight-charts` v5 (Apache-2.0)
- **Server Proxy:** Node.js, Express 4, Zod 4, `tsx`
- **Testing:** Vitest 5

---

## 5. Architecture

```text
React Workspace (src/features/*)
   ├── Zustand Store (src/stores/useWorkspaceStore.ts)
   ├── Pure Math & Indicators (src/utils/financialMath.ts, indicators.ts, screenerEngine.ts)
   ├── Storage & Auth Abstractions (src/services/storage/*, src/services/auth/*)
   └── MarketDataService Router (src/services/market-data/*)
          ├── DemonstrationMarketProvider (Local deterministic fallback)
          └── /api/market/* Express Proxy (server.ts)
                 ├── Twelve Data / Finnhub / Alpha Vantage / CoinGecko
                 └── Server-side TTL Cache + Rate Limiter + Zod Validation
```

---

## 6. Folder Structure

```text
marketpulse/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── charts/          # ChartCanvas, DrawingOverlay, Sparkline, DataQualityTag
│   │   └── layout/          # WorkspaceShell, WatchlistPanel, SearchModal, NotificationDrawer
│   ├── config/
│   │   └── instruments.ts   # Centralized multi-asset catalog & provider capability matrix
│   ├── features/
│   │   ├── overview/        # Market Overview Dashboard
│   │   ├── charts/          # ChartWorkspaceView (1x1, 2x1, 2x2)
│   │   ├── screener/        # ScreenerView
│   │   ├── heatmaps/        # HeatmapsView
│   │   ├── analytics/       # AnalyticsView & AssetDetailsView
│   │   ├── portfolio/       # PortfolioView
│   │   ├── alerts/          # AlertsView
│   │   ├── news/            # IntelligenceView (News & Economic Calendar)
│   │   └── settings/        # SettingsView (Theme, Timezone, Provider Config)
│   ├── services/
│   │   ├── auth/            # AuthAdapter interface + LocalGuestAuthAdapter
│   │   ├── market-data/     # DemonstrationProvider, MarketDataService, WebSocketStreamClient
│   │   └── storage/         # Versioned StorageAdapter + RemoteSyncAdapter blueprint
│   ├── stores/              # Zustand store
│   ├── types/               # Strict TypeScript domain contracts
│   ├── utils/               # Financial math, 21 indicators, screener & alert logic
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests/                   # Vitest unit & integration suites
├── server.ts                # Express API proxy + Vite dev/static server
├── .env.example
├── vercel.json
├── netlify.toml
├── LICENSE
└── package.json
```

---

## 7. Prerequisites

- **Node.js:** v20.x or v22.x LTS
- **npm:** v10+
- **Editor:** Visual Studio Code (recommended)

---

## 8. Installation

```bash
git clone <your-repo-url>
cd marketpulse
npm install
```

---

## 9. Local Startup

Start the Express + Vite development server on port 3000:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser. No API keys are required to run in Demonstration Mode.

---

## 10. Development Workflow

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Express + Vite dev server on port 3000 |
| `npm run build` | Build production frontend bundle to `dist/` |
| `npm run start` | Run production Express server serving `dist/` and `/api/*` |
| `npm run preview` | Preview static `dist/` build locally |
| `npm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `npm run lint` | Verify TypeScript compilation cleanly |
| `npm run test` | Execute Vitest test suite |

---

## 11. Market Data Architecture

All market components consume normalized `MarketQuote`, `OHLCVBar`, and `MarketNewsItem` interfaces via `marketDataService`. Every quote and chart bar series carries an explicit `dataQuality` field (`'live' | 'delayed' | 'historical' | 'cached' | 'demonstration'`) so simulated or cached data is never misrepresented as real-time exchange feeds.

---

## 12. API Provider Configuration

To connect live market data providers, copy `.env.example` to `.env` (never commit `.env`) and populate server-side keys:

- **Twelve Data (`TWELVE_DATA_API_KEY`):** Multi-asset REST & WebSocket. Free tier ~800 credits/day, 8 req/min.
- **Finnhub (`FINNHUB_API_KEY`):** US Equities, FX, Crypto quotes, news, and WebSockets. Free tier 60 req/min.
- **CoinGecko (`ENABLE_PUBLIC_COINGECKO=true` or `COINGECKO_API_KEY`):** Crypto spot & OHLC data. Requires "Powered by CoinGecko" attribution.
- **Alpha Vantage (`ALPHA_VANTAGE_API_KEY`):** Equities/FX/Crypto historical data. Free tier 25 req/day.

After setting environment variables and restarting `npm run dev`, open **Settings** in the app and activate the configured provider.

---

## 13. Demonstration Mode

When no external provider keys are configured, MARKETPULSE runs in `DEMO MODE`. Historical OHLCV series are generated deterministically per symbol and timeframe with realistic volatility profiles and explicitly tagged `DEMO · Demonstration Engine`.

---

## 14. Environment Variables

See `.env.example` for all supported variables. Private API keys **must never** be prefixed with `VITE_`.

---

## 15. Authentication Readiness

`src/services/auth/authAdapter.ts` defines the `AuthAdapter` contract (`LocalGuestAuthAdapter` active by default). Public market exploration never forces sign-in; future Supabase Auth or OAuth can be plugged in via `AuthAdapter`.

---

## 16. Database Readiness

`src/services/storage/storageAdapter.ts` provides a `RemoteSyncAdapter` stub ready to persist watchlists, drawings, alerts, and portfolios to PostgreSQL / Supabase with Row-Level Security.

---

## 17. Storage Architecture

Non-sensitive workspace preferences, watchlists, chart layouts, drawings, and local portfolio entries are stored in `localStorage` under a versioned schema (`SCHEMA_VERSION = 1`) with automatic migration support (`migrateWorkspaceData`). API keys and secrets are never stored in browser storage.

---

## 18. Security Practices

- Zero private API keys in frontend bundles or `VITE_*` variables.
- Server-side `/api/*` proxy validates all query parameters with Zod schemas.
- Per-IP rate limiting (120 req/min) and TTL response caching on `/api/*`.
- Safe React text bindings; external news links validated for `http:`/`https:` schemes and opened with `rel="noopener noreferrer"`.
- Security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`).

---

## 19. Testing

Run the automated test suite covering financial precision math, OHLCV validation, all 21 technical indicators, screener filters, alert condition evaluation, and provider/storage adapters:

```bash
npm run test
```

---

## 20. Production Build

```bash
npm run build
npm run start
```

---

## 21. Vercel Deployment

`vercel.json` is included for static SPA deployment (`dist/` output + SPA rewrites + security headers). For live `/api/market/*` proxying on Vercel, deploy `server.ts` routes as Vercel Serverless Functions with your API keys set in Vercel Project Environment Variables.

---

## 22. Netlify Deployment

`netlify.toml` is included for static SPA deployment (`dist/` publish + SPA `/* -> /index.html` redirect + security headers). For live proxying, wrap upstream fetches in Netlify Functions and store provider keys in Netlify Environment Variables.

---

## 23. GitHub Workflow

`.gitignore` excludes `.env*` (while keeping `.env.example`), `node_modules/`, `dist/`, and `coverage/`. Run `npm run typecheck && npm run test && npm run build` prior to pushing commits.

---

## 24. Troubleshooting

- **Port 3000 already in use:** Stop conflicting processes or set `PORT=3000` cleanly before `npm run dev`.
- **Provider shows "Key Not Set" in Settings:** Confirm `.env` exists in the project root, uses exact variable names from `.env.example`, and restart the server.
- **Chart appears blank after resize:** Ensure parent container has explicit height; `ResizeObserver` automatically re-measures on layout changes.

---

## 25. Known Limitations

- **Browser-Only Alerts:** Alerts evaluate actively while MARKETPULSE is open in the browser. Continuous 24/7 background alerting or email/SMS delivery requires deploying a server-side worker.
- **Economic Calendar:** Currently uses labelled demonstration macroeconomic releases until a dedicated licensed calendar provider is connected.
- **No Trade Execution:** MARKETPULSE is strictly an analytical and portfolio monitoring tool, not a brokerage.

---

## 26. Future Development Possibilities

- Supabase Auth + PostgreSQL Row-Level Security cloud synchronization
- Dedicated server-side WebSocket fanout and background price alert worker
- Multi-currency FX portfolio conversion using live spot rates

---

## 27. License

MIT License — see [LICENSE](./LICENSE). Includes Apache-2.0 attribution for TradingView Lightweight Charts.
