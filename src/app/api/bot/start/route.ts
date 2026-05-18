import { NextResponse } from "next/server";
import { db, botConfig, botStats } from "@/db";
import { sql } from "drizzle-orm";
import { runAIBotCycle, getAISummary } from "@/lib/ai-bot";

// POST /api/bot/start — activate bot, run first cycle
export async function POST() {
  await db.update(botConfig).set({ isActive: true }).where(sql`id = 1`);
  const result = await runAIBotCycle();
  const signals = getAISummary();
  const [stats] = await db.select().from(botStats).limit(1);

  return NextResponse.json({
    status: "active",
    signals,
    cycleResult: result,
    stats,
  });
}
