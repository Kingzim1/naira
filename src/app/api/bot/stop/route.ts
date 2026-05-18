import { NextResponse } from "next/server";
import { db, botConfig } from "@/db";
import { sql } from "drizzle-orm";

// POST /api/bot/stop
export async function POST() {
  await db.update(botConfig).set({ isActive: false }).where(sql`id = 1`);
  return NextResponse.json({ status: "stopped" });
}
