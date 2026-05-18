import { NextResponse } from "next/server";
import { db, trades } from "@/db";
import { sql, desc } from "drizzle-orm";

// GET /api/trades — list with optional ?status query
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  let q = db.select().from(trades).orderBy(desc(trades.openedAt));
  if (status && status !== "all") {
    q = q.where(sql`status = ${status}`) as any;
  }

  const all = await q.limit(50);
  return NextResponse.json({ trades: all });
}
