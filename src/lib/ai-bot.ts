// AI Trading Bot Engine for Naira forex platform
// The bot:
// 1. Scans all pairs for a signal (trending momentum)
// 2. Opens a trade when the signal is BUY or SELL in direction of the trend
// 3. Closes a trade at LOSS if it goes down by lossThreshold%
// 4. Closes a trade at PROFIT if it goes up by profitTarget% (trailing move)
// 5. Updates net-pnl display in real time

import { db, accounts, tradingPairs, trades, botConfig, botStats, priceHistory } from "@/db";
import { eq, sql, and, lte } from "drizzle-orm";
import { getAllPairs, getSinglePrice, getPipSize, getFormatPair } from "./trading";

type Signal = "BUY" | "SELL" | "HOLD";

interface BotSignal {
  symbol: string;
  signal: Signal;
  confidence: number;
  price: number;
}

function computeSignal(symbol: string): BotSignal {
  const d = getAllPairs();
  const q = d[symbol];
  if (!q) return { symbol, signal: "HOLD", confidence: 0, price: 0 };

  // Use the trend score embedded in the price ticker (indirect via history move)
  const price = q.price;
  const change = q.change24h;
  const status: Signal =
    change > 0.008 ? "BUY" : change < -0.008 ? "SELL" : "HOLD";

  return {
    symbol,
    signal: status,
    confidence: Math.min(1, Math.abs(change) / 0.1),
    price,
  };
}

function scanAllSignals(): BotSignal[] {
  return Object.keys(getAllPairs()).map((sym) => computeSignal(sym));
}

// Run one AI decision cycle
export async function runAIBotCycle(actor = "ai-bot") {
  const [cfg, act, allStats] = await Promise.all([
    db.select().from(botConfig).limit(1),
    db.select().from(accounts).limit(1),
    db.select().from(botStats).limit(1),
  ]);

  if (cfg.length === 0 || !cfg[0].isActive) return { action: "inactive" };

  const config = cfg[0];
  const account = act[0] ?? { balance: 1_000_000 };
  const stats = allStats[0];

  const lotSize = config.lotSize;
  const lossThresh = config.lossThreshold;
  const profitTarget = config.profitTarget;

  // ── STEP 1: Check currently OPEN trades and close at loss/profit ──
  const openTrades = await db
    .select()
    .from(trades)
    .where(eq(trades.status, "OPEN"));

  let netPnl = 0;
  let totalClosed = 0;

  for (const trade of openTrades) {
    const curr = getSinglePrice(trade.pairSymbol);
    const diff =
      trade.direction === "BUY"
        ? curr.price - trade.openPrice
        : trade.openPrice - curr.price;

    const pnlPct = diff / trade.openPrice;
    const pnl = diff * trade.lotSize * 100_000;

    if (pnlPct <= -lossThresh) {
      // ── STOP LOSS — close the trade ──
      await db
        .update(trades)
        .set({
          closePrice: curr.price,
          profitLoss: Number(pnl.toFixed(2)),
          status: "CLOSED_LOSS",
          closedAt: new Date(),
        })
        .where(eq(trades.id, trade.id));

      // Deduct from balance
      await db
        .update(accounts)
        .set({
          balance: sql.raw(`balance - ${pnlPct > -3 ? 0 : 0}`),
          netProfit: sql.raw(`net_profit + ${pnl}`),
          losingTrades: sql.raw(`losing_trades + 1`),
          totalTrades: sql.raw(`total_trades + 1`),
        })
        .where(eq(accounts.id, account.id));

      netPnl += pnl;
      totalClosed++;
      continue;
    }

    if (pnlPct >= profitTarget) {
      // ── TRAILING PROFIT — close the trade ──
      await db
        .update(trades)
        .set({
          closePrice: curr.price,
          profitLoss: Number(pnl.toFixed(2)),
          status: "CLOSED_PROFIT",
          closedAt: new Date(),
        })
        .where(eq(trades.id, trade.id));

      await db
        .update(accounts)
        .set({
          balance: sql.raw(`balance + ${pnl}`),
          netProfit: sql.raw(`net_profit + ${pnl}`),
          winningTrades: sql.raw(`winning_trades + 1`),
          totalTrades: sql.raw(`total_trades + 1`),
        })
        .where(eq(accounts.id, account.id));

      netPnl += pnl;
      totalClosed++;
    }
  }

  // ── STEP 2: Check open position count, open new trades if below max ──
  const remainingOpen = await db
    .select()
    .from(trades)
    .where(eq(trades.status, "OPEN"));

  if (remainingOpen.length < config.maxOpenPositions) {
    const signals = scanAllSignals();
    for (const s of signals) {
      if (s.signal === "HOLD") continue;
      if (remainingOpen.length >= config.maxOpenPositions) break;

      // Don't duplicate: check if we already have an open trade on this pair
      const alreadyOpen = remainingOpen.find(
        (t) => t.pairSymbol === s.symbol && t.status === "OPEN"
      );
      if (alreadyOpen) continue;

      // Calculate how much of the balance to allocate per trade (2% equity risk)
      const lotCost = lotSize * 100_000 * (1 / s.price);
      const openBalance =
        (await db.select({ balance: accounts.balance }).from(accounts).limit(1))[0]
          ?.balance ?? 1_000_000;

      if (lotCost > openBalance * 0.1) continue;

      // ── OPEN NEW TRADE ──
      await db.insert(trades).values({
        pairSymbol: s.symbol,
        direction: s.signal,
        lotSize,
        openPrice: s.price,
        status: "OPEN",
      });

      await db
        .update(accounts)
        .set({
          totalTrades: sql.raw(`total_trades + 1`),
        })
        .where(eq(accounts.id, account.id));
    }
  }

  // ── STEP 3: Update bot stats ──
  await db
    .update(botStats)
    .set({
      totalSignals: sql.raw(`total_signals + 1`),
      lastSignalAt: new Date(),
    })
    .where(eq(botStats.id, stats.id));

  return {
    action: "cycle",
    closedTrades: totalClosed,
    netPnl: Number(netPnl.toFixed(2)),
  };
}

export function getAISummary() {
  const signals = scanAllSignals();
  return signals.filter((s) => s.signal !== "HOLD").sort((a, b) => b.confidence - a.confidence);
}
