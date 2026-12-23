# 876investments

A modern, broker-style dashboard for the **Jamaica Stock Exchange (JSE)**: candlestick charts with volume and moving averages, a sortable market table with a watchlist, and a portfolio tracker that shows profit and loss **after fees**.

**Runs at $0/month.** No paid APIs, no database, no server.

## How it works

```
GitHub Actions (weekdays, 3:30pm Jamaica)        Vercel (free plan)
  scripts/collect.mjs                              Next.js static site
  ├─ fetches each tracked stock page from          ├─ reads data/*.json at build time
  │  jamstockex.com (30 s apart, per robots.txt)   ├─ /            market overview + watchlist
  ├─ parses ~18 months of daily OHLC + volume      ├─ /stock/GK    candlestick chart, stats, earnings
  └─ commits data/prices/*.json + quotes.json ──►  └─ /portfolio   holdings & P&L (browser-only storage)
                                     (each data commit triggers a rebuild)
```

- **Data**: the JSE's public instrument pages embed daily history. The collector merges each day into `data/prices/{SYMBOL}.json`, so history keeps growing past the 18 months the site shows.
- **Charts**: [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts) for daily candles and volume, with 20/50-day moving averages.
- **Privacy**: portfolio holdings and the watchlist are stored in your browser's `localStorage`, never in this repo. There's an export/import button for backups.

## Tracking more stocks

Add `{ "symbol": "XYZ", "id": 123 }` to `config/tracked.json`. The `id` is the number in the JSE URL `jamstockex.com/trading/instruments?instrument=123`, and `data/instruments.json` lists every instrument with its id. Pushing the change runs the collector.

## Run locally

```bash
npm install
npm run collect   # fetch fresh prices (takes ~30 s per stock)
npm run dev       # http://localhost:3000
```

## Stack

Next.js 15 (App Router, static generation) · TypeScript · Tailwind CSS 4 · Lightweight Charts 5 · GitHub Actions · Vercel

---

Price data comes from the Jamaica Stock Exchange's public website (jamstockex.com). This project isn't affiliated with the JSE. Nothing here is investment advice.
