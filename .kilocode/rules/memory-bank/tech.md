# Technical Context: Naira AI Forex Platform

## Technology Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js | 16.x | React framework with App Router |
| React | 19.x | UI library |
| TypeScript | 5.9.x | Type-safe JavaScript |
| Tailwind CSS | 4.x | Utility-first CSS framework |
| Drizzle ORM | 0.45.x | SQL ORM for SQLite |
| @kilocode/app-builder-db | latest | Remote SQLite database client |
| drizzle-kit | 0.31.x | Migration generation & runner |
| Bun | latest | Package manager & runtime |

## Database

### Type

Remote SQLite via `@kilocode/app-builder-db` (`SqliteRemoteDatabase` proxy).  
Requires `DB_URL` + `DB_TOKEN` environment variables (provided by the sandbox at runtime).

### Schema — `src/db/schema.ts`

```typescript
accounts          — balance (NGN), netProfit, trade counters
tradingPairs      — pair symbols, pip sizes, min/max lot sizes
trades            — open / closed profit / closed loss trade records
botConfig         — lossThreshold, profitTarget, maxOpenPositions, lotSize
botStats          — totalSignals, profitableTrades, losingTrades, totalProfit, totalLoss
priceHistory      — archived price ticks per pair
```

### Migrations

`drizzle.config.ts` → `src/db/migrations/0000_outstanding_ultimates.sql`  
Run with `bun db:migrate` (auto-runs in sandbox after push).

### Seed Endpoint

`POST /api/seed` drops & recreates all tables, inserts one account (₦1,000,000), the 10 NGN pairs, default bot config, and empty stats rows.

## AI Trading Bot — `src/lib/ai-bot.ts`

### Signal Detection

- <code>getAllPairs()</code> from <code>src/lib/trading.ts</code> returns live rates
- Each pair maintains a rolling 60-tick history; <code>trendScore</code> is the mean of the last 10 deltas × 1000, clamped to `[-1, 1]`
- `change24h > +0.8%` → BUY signal; `< -0.8%` → SELL signal; confidence = `|change| / 10`

### Position Management

| Action | Condition |
|--------|-----------|
| **Stop Loss (close LOSS)** | P/L % drops below `lossThreshold` (default 2%) |
| **Take Profit (close PROFIT)** | P/L % exceeds `profitTarget` (default 4%) |
| **Open Trade** | Pair has BUY/SELL signal AND open positions < `maxOpenPositions` |

`runAIBotCycle()` iterates open trades, kills losers, captures winners, then opens new positions from fresh signals.  
Triggered by `POST /api/bot/start` and `POST /api/bot/toggle` or manually via **Force Run** button.

## API Route Reference

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/pairs` | GET | Live rates for all 10 NGN pairs |
| `/api/prices` | GET | Raw price data |
| `/api/balance` | GET | Account summary |
| `/api/trade` | POST | Open or close a trade |
| `/api/trades` | GET | Trade history (filter with `?status=CLOSED_PROFIT`) |
| `/api/seed` | POST | Hard-reset + seed database |
| `/api/bot/status` | GET | Full bot+account status |
| `/api/bot/start` | POST | Set active=true, run first cycle |
| `/api/bot/stop` | POST | Set active=false |
| `/api/bot/toggle` | POST | Start or stop (use `forceStart:true/false`) |

## Price Simulation — `src/lib/trading.ts`

- Base rates for all 10 pairs (approx. real market)
- Each tick: `newPrice = oldPrice × (1 + trendScore × 0.0015 + (rand−0.5)×2×vol)`
- Volatility: major pairs (USD) ~0.3%, minor pairs ~0.4%
- `trendScore` is updated each tick from the last 10 price deltas

## File Structure

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                        # Dashboard (client component)
│   ├── globals.css
│   └── api/
│       ├── pairs/route.ts
│       ├── balance/route.ts
│       ├── trade/route.ts
│       ├── trades/route.ts
│       ├── prices/route.ts
│       ├── seed/route.ts
│       └── bot/{start,stop,status,toggle}/route.ts
├── db/
│   ├── index.ts                        # Lazy DB client via Proxy
│   ├── schema.ts
│   ├── migrate.ts
│   └── migrations/0000_*.sql
└── lib/
    ├── trading.ts                      # Rate simulation engine
    └── ai-bot.ts                       # AI trading engine
```

## Development Commands

```bash
bun install         # Install dependencies
bun typecheck       # TypeScript check
bun lint            # ESLint
npx next build      # Production build
```

## Deployment

- Set `DB_URL` and `DB_TOKEN` environment variables in the target environment
- Run `npx next build && npx next start`
- Pages render as static content; API routes are dynamic server functions
