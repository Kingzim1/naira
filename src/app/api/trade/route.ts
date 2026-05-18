import { NextResponse } from "next/server";
import { db, trades, accounts, botConfig } from "@/db";
import { eq, sql } from "drizzle-orm";

// POST /api/trade  — open or close a trade
// body: { symbol, direction: "BUY"|"SELL", lotSize, action: "open"|"close", tradeId? }
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { symbol, direction, lotSize, action, tradeId } = body;

  if (!symbol || !direction || !lotSize || !action) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (action === "open") {
    const [openCountRow] = await db
      .select({ count: sql<number>`count(*)` })
      .from(trades)
      .where(eq(trades.status, "OPEN"));

    const [cfg] = await db.select().from(botConfig).limit(1);

    if ((openCountRow?.count ?? 0) >= (cfg?.maxOpenPositions ?? 5)) {
      return NextResponse.json({ error: "Max open positions reached" }, { status: 400 });
    }

    const { getSinglePrice } = await import("@/lib/trading");
    const priceData = getSinglePrice(symbol);

    await db.insert(trades).values({
      pairSymbol: symbol,
      direction,
      lotSize,
      openPrice: priceData.price,
      status: "OPEN",
    });

    return NextResponse.json({ success: true });
  }

  if (action === "close") {
    if (!tradeId) return NextResponse.json({ error: "tradeId required" }, { status: 400 });

    const [trade] = await db.select().from(trades).where(eq(trades.id, tradeId)).limit(1);
    if (!trade || trade.status !== "OPEN") {
      return NextResponse.json({ error: "Trade not found or already closed" }, { status: 404 });
    }

    const { getSinglePrice } = await import("@/lib/trading");
    const curr = getSinglePrice(trade.pairSymbol);
    const diff = trade.direction === "BUY"
      ? curr.price - trade.openPrice
      : trade.openPrice - curr.price;
    const pnl = diff * trade.lotSize * 100_000;

    await db
      .update(trades)
      .set({
        closePrice: curr.price,
        profitLoss: Number(pnl.toFixed(2)),
        status: pnl >= 0 ? "CLOSED_PROFIT" : "CLOSED_LOSS",
        closedAt: new Date(),
      })
      .where(eq(trades.id, tradeId));

    await db
      .update(accounts)
      .set({
        balance: sql.raw(`balance + ${pnl}`),
        netProfit: sql.raw(`net_profit + ${pnl}`),
        winningTrades: sql.raw(`winning_trades + ${pnl >= 0 ? 1 : 0}`),
        losingTrades: sql.raw(`losing_trades + ${pnl >= 0 ? 0 : 1}`),
        totalTrades: sql.raw(`total_trades + 1`),
      })
      .where(sql`id = 1`);

    return NextResponse.json({ success: true, pnl: Number(pnl.toFixed(2)) });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
