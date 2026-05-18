# Active Context: Naira AI Forex Platform

## Current State

**Status**: ✅ Fully implemented — lint + typecheck pass, production build succeeds.

The platform is a complete forex trading application built on Next.js 16 with an AI trading bot engine, Naira currency support, and live rate simulation.

## Recently Completed

- [x] Next.js 16 + TypeScript + Tailwind CSS 4 setup
- [x] Database schema with Drizzle ORM + remote SQLite
- [x] 10 Naira forex trading pairs (NGN/USD, NGN/EUR, NGN/GBP, NGN/JPY, NGN/GNF, NGN/XOF, NGN_ZAR, USD/NGN, EUR/NGN, GBP/NGN)
- [x] Account/balance model (NGN)
- [x] Trades model (open/closed profit/closed loss)
- [x] AI trading bot engine with loss-cutting and profit-trailing
- [x] AI bot signal detection via trend momentum on live simulated rates
- [x] API routes: `/api/pairs`, `/api/balance`, `/api/trade`, `/api/trades`, `/api/prices`, `/api/seed`, `/api/bot/start`, `/api/bot/stop`, `/api/bot/status`, `/api/bot/toggle`
- [x] Full dark-themed UI dashboard with live pairs table, manual trade panel, bot control, trade history, and bot activity log
- [x] `drizzle.config.ts` + generated migration `0000_outstanding_ultimates.sql`
- [x] Production build passes (`npx next build`)
- [x] `DB_URL`/`DB_TOKEN` env vars required for runtime (see `src/db/index.ts` lazy init)

## File Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout (updated: "Naira AI Forex" title)
│   ├── page.tsx                # Full trading dashboard (client component)
│   ├── globals.css             # Tailwind CSS 4 imports
│   ├── api/
│   │   ├── pairs/route.ts      # Live NGN forex rates + pair metadata
│   │   ├── balance/route.ts    # Account summary
│   │   ├── trade/route.ts      # Open / close trades
│   │   ├── trades/route.ts     # Trade history list
│   │   ├── prices/route.ts     # Live prices for all pairs
│   │   ├── seed/route.ts       # DB seed (init account, pairs, config)
│   │   ├── bot/
│   │   │   ├── start/route.ts  # Activate bot, run first cycle
│   │   │   ├── stop/route.ts   # Deactivate bot
│   │   │   ├── status/route.ts # Full bot + account status
│   │   │   └── toggle/route.ts # Start/stop toggle
│   └── ...
├── db/
│   ├── index.ts                # Lazy DB client (Proxy, no eager connection)
│   ├── schema.ts               # 6 tables: accounts, tradingPairs, trades, botConfig, botStats, priceHistory
│   ├── migrate.ts              # Migration runner
│   └── migrations/
│       └── 0000_outstanding_ultimates.sql
├── lib/
│   ├── trading.ts              # NGN pair base rates, price walker, getAllPairs()
│   └── ai-bot.ts               # AI bot engine (runAIBotCycle, getAISummary)
```

## Database Tables

| Table | Purpose |
|-------|---------|
| `accounts` | Trading account: balance (NGN), netProfit, trade counters |
| `tradingPairs` | Available NGN forex pairs with pip sizes |
| `trades` | Open and closed trade records |
| `botConfig` | Stop-loss %, profit-target %, max positions, lot size |
| `botStats` | Signals sent, wins/losses, cumulative PnL |
| `priceHistory` | Historical price tick archive |

## AI Bot Logic

The bot runs `runAIBotCycle()` on each trigger:
1. **Scan all NGN pairs** — compute a `trendScore` from the last 10 price ticks
2. **Close losing trades** — any open trade whose P/L drops below `lossThreshold` (default −2%) gets closed as `CLOSED_LOSS`
3. **Close winning trades** — any open trade whose P/L exceeds `profitTarget` (default +4%) gets closed as `CLOSED_PROFIT`
4. **Open new trades** — for each pair where `change24h > +0.8%` → BUY, `change24h < −0.8%` → SELL (confidence scaled), up to `maxOpenPositions` concurrent positions

## UI Sections

| Section | Description |
|---------|-------------|
| Balance row | 4 stat cards: Balance ₦, Net P/L, Win Rate %, Total Trades |
| Bot Control | Start/Stop toggle, force run, config display, stats counters |
| Manual Trade | Select NGN pair, BUY/SELL, lot size, open button |
| Live Rates | All 10 pairs with price, 24h %, high/low, trend badge |
| Open Positions | Active trades with manual close button |
| Trade History | Last 30 closed trades with P/L |
| Bot Log | Real-time activity log |

## Quick Start

1. Set `DB_URL` and `DB_TOKEN` (sandbox provides these automatically)
2. Visit the dashboard → click **"Initialize Trading Platform"** (calls `POST /api/seed`)
3. Click **▶ Start Bot** to activate the AI engine
4. ⚡ Click **Force Run AI Cycle** to sweep stop-loss / take-profit on all open trades
5. Use the Manual Trade panel to open individual positions

## Session History

| Date | Changes |
|------|---------|
| 2026-05-18 | Full forex platform built: schema, lib, API routes, dashboard UI |
