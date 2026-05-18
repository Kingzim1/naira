import { NextResponse } from "next/server";
import { db, accounts, botConfig, botStats, tradingPairs } from "@/db";
import { sql } from "drizzle-orm";

// POST /api/seed — hard-reset DB with fresh data
export async function POST() {
  await db.delete(accounts);
  await db.delete(tradingPairs);
  await db.delete(botConfig);
  await db.delete(botStats);

  // ── Create account ──
  await db.insert(accounts).values({
    balance: 1_000_000,
    currency: "NGN",
    netProfit: 0,
    totalTrades: 0,
    winningTrades: 0,
    losingTrades: 0,
  });

  // ── Bot config ──
  await db.insert(botConfig).values({
    isActive: false,
    maxOpenPositions: 5,
    lossThreshold: 0.02,
    profitTarget: 0.04,
    lotSize: 0.1,
    tradeIntervalMs: 5000,
  });

  // ── Bot stats ──
  await db.insert(botStats).values({
    totalSignals: 0,
    profitableTrades: 0,
    losingTrades: 0,
    totalProfit: 0,
    totalLoss: 0,
  });

  // ── Trading pairs ──
  await db.insert(tradingPairs).values([
    { symbol: "NGN_USD",  baseCurrency: "NGN", quoteCurrency: "USD", minLotSize: 0.01, maxLotSize: 10, pipSize: 0.02 },
    { symbol: "NGN_EUR",  baseCurrency: "NGN", quoteCurrency: "EUR", minLotSize: 0.01, maxLotSize: 10, pipSize: 0.02 },
    { symbol: "NGN_GBP",  baseCurrency: "NGN", quoteCurrency: "GBP", minLotSize: 0.01, maxLotSize: 10, pipSize: 0.03 },
    { symbol: "NGN_JPY",  baseCurrency: "NGN", quoteCurrency: "JPY", minLotSize: 0.01, maxLotSize: 10, pipSize: 0.01 },
    { symbol: "NGN_GNF",  baseCurrency: "NGN", quoteCurrency: "GNF", minLotSize: 0.01, maxLotSize: 10, pipSize: 0.005 },
    { symbol: "NGN_XOF",  baseCurrency: "NGN", quoteCurrency: "XOF", minLotSize: 0.01, maxLotSize: 10, pipSize: 0.005 },
    { symbol: "NGN_ZAR",  baseCurrency: "NGN", quoteCurrency: "ZAR", minLotSize: 0.01, maxLotSize: 10, pipSize: 0.2  },
    { symbol: "USD_NGN",  baseCurrency: "USD", quoteCurrency: "NGN", minLotSize: 0.01, maxLotSize: 10, pipSize: 2    },
    { symbol: "EUR_NGN",  baseCurrency: "EUR", quoteCurrency: "NGN", minLotSize: 0.01, maxLotSize: 10, pipSize: 2    },
    { symbol: "GBP_NGN",  baseCurrency: "GBP", quoteCurrency: "NGN", minLotSize: 0.01, maxLotSize: 10, pipSize: 3    },
  ]);

  return NextResponse.json({
    success: true,
    message: "Database seeded — account, bot config, pairs and stats restored.",
  });
}
