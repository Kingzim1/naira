import { NextResponse } from "next/server";
import { db, botConfig, botStats } from "@/db";
import { sql } from "drizzle-orm";

// POST /api/bot/toggle — start or stop the bot
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { forceStart, forceStop } = body;

  const [cfg] = await db.select().from(botConfig).limit(1);

  if (forceStart || (!cfg?.isActive && !forceStop)) {
    await db.update(botConfig).set({ isActive: true }).where(sql`id = 1`);
  } else if (forceStop || cfg?.isActive) {
    await db.update(botConfig).set({ isActive: false }).where(sql`id = 1`);
  }

  const [newCfg, stats] = await Promise.all([
    db.select().from(botConfig).limit(1),
    db.select().from(botStats).limit(1),
  ]);

  return NextResponse.json({
    status: newCfg[0]?.isActive ? "active" : "stopped",
    config: newCfg[0],
    stats: stats[0],
  });
}
