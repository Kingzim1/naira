import { NextResponse } from "next/server";
import { db, accounts, trades } from "@/db";
import { sql } from "drizzle-orm";

export async function GET() {
  const [account] = await Promise.all([
    db.select().from(accounts).limit(1),
    db.select().from(accounts).limit(1),
  ]);

  const acc = account[0];
  return NextResponse.json({
    balance: acc?.balance ?? 0,
    currency: "NGN",
    netProfit: acc?.netProfit ?? 0,
    totalTrades: acc?.totalTrades ?? 0,
    winningTrades: acc?.winningTrades ?? 0,
    losingTrades: acc?.losingTrades ?? 0,
    winRate: acc?.totalTrades > 0 ? (acc.winningTrades / acc.totalTrades) * 100 : 0,
  });
}
