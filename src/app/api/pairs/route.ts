import { NextResponse } from "next/server";
import { db, tradingPairs } from "@/db";
import { getAllPairs, getFormatPair, getPipSize } from "@/lib/trading";
import type { PriceData } from "@/lib/trading";

export async function GET() {
  const live = getAllPairs();
  const rows = await db.select().from(tradingPairs);
  const dbMap = Object.fromEntries(rows.map((r) => [r.symbol, r]));

  const merged = Object.entries(live).map(([pairSym, pd]) => {
    const info = dbMap[pairSym];
    const { symbol: _ignored, ...priceRest }: PriceData = pd as PriceData;
    return {
      symbol: pairSym,
      display: getFormatPair(pairSym),
      baseCurrency: info?.baseCurrency ?? pairSym.slice(0, 3),
      quoteCurrency: info?.quoteCurrency ?? pairSym.slice(4, 7),
      price: pd.price,
      change24h: pd.change24h,
      high24h: pd.high24h,
      low24h: pd.low24h,
      trend: pd.trend,
      pipSize: getPipSize(pairSym),
      isActive: true,
    };
  });

  return NextResponse.json({ pairs: merged });
}
