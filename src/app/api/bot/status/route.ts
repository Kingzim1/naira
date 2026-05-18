import { NextResponse } from "next/server";
import { db, botConfig, botStats, trades, accounts } from "@/db";
import { sql, eq, and } from "drizzle-orm";
import { runAIBotCycle, getAISummary } from "@/lib/ai-bot";

// GET /api/bot/status
export async function GET() {
  const [cfg, stats, openTrades, [account]] = await Promise.all([
    db.select().from(botConfig).limit(1),
    db.select().from(botStats).limit(1),
    db.select().from(trades).where(eq(trades.status, "OPEN")),
    db.select().from(accounts).limit(1),
  ]);

  return NextResponse.json({
    isActive: cfg[0]?.isActive ?? false,
    config: cfg[0],
    stats: stats[0],
    openTradesCount: openTrades.length,
    balance: account?.balance ?? 0,
    netProfit: account?.netProfit ?? 0,
  });
}
