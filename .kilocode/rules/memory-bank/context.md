# Active Context: Naira AI Forex Platform + Multi-Chain Wallet

## Current State

**Status**: ✅ Multi-chain wallet implemented — lint + typecheck pass, production build succeeds.

The platform includes:
- Complete forex trading application built on Next.js 16 with AI trading bot engine
- **NEW**: Multi-chain cryptocurrency wallet with seed phrase generation, key import/export, swap, send, receive, and Naira bank withdrawal

## Recently Completed

- [x] Multi-chain wallet implementation:
  - [x] 12-word seed phrase generation using BIP39
  - [x] Private key import/export functionality
  - [x] Multi-chain support (Ethereum, BSC, Polygon, Optimism, Arbitrum)
  - [x] Token list for swap (ETH, USDT, USDC, DAI, WBTC, BNB, CAKE, MATIC, WETH)
  - [x] Import wallet via mnemonic or private key
  - [x] Export wallet keys (mnemonic + private key)
  - [x] Send tokens to any address
  - [x] Swap tokens between chains
  - [x] Withdraw to Naira bank (NGN)
  - [x] Persist wallet state with zustand
  - [x] UI components (Dialog, Tabs)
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
│   ├── wallet/
│   │   └── page.tsx            # Multi-chain wallet UI (client component)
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
├── components/
│   └── ui/
│       ├── dialog.tsx          # Dialog component
│       └── tabs.tsx            # Tabs component
├── lib/
│   ├── utils.ts                # Utility functions (cn)
│   ├── wallet-store.ts         # Wallet state management with zustand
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

| Date | Changes |
|------|---------|
| 2026-05-21 | Added multi-chain cryptocurrency wallet with seed phrase generation, import/export keys, swap, send, receive, and NGN bank withdrawal |
| 2026-05-18 | Full forex platform built: schema, lib, API routes, dashboard UI |
