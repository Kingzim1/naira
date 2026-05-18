import { NextResponse } from "next/server";
import { getAllPairs } from "@/lib/trading";

// GET /api/prices
export async function GET() {
  const pairs = getAllPairs();
  return NextResponse.json({ prices: pairs, timestamp: Date.now() });
}
