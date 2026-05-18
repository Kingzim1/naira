// Naira (NGN) forex pairs — base exchange rates approximated to real market
const BASE_RATES: Record<string, { base: string; quote: string; price: number }> = {
  NGN_USD:  { base: "NGN", quote: "USD", price: 1400 },
  NGN_EUR:  { base: "NGN", quote: "EUR", price: 1600 },
  NGN_GBP:  { base: "NGN", quote: "GBP", price: 1800 },
  NGN_JPY:  { base: "NGN", quote: "JPY", price: 9.5 },
  NGN_GNF:  { base: "NGN", quote: "GNF", price: 1.05 },
  NGN_XOF:  { base: "NGN", quote: "XOF", price: 2.10 },
  NGN_ZAR:  { base: "NGN", quote: "ZAR", price: 75 },
  USD_NGN:  { base: "USD", quote: "NGN", price: 1400 },
  EUR_NGN:  { base: "EUR", quote: "NGN", price: 1600 },
  GBP_NGN:  { base: "GBP", quote: "NGN", price: 1800 },
};

export interface PriceData {
  symbol: string;
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  trend: "up" | "down" | "neutral";
}

// Price state per pair
interface PriceState {
  price: number;
  history: number[];
  trendScore: number; // -1 to +1
}

const priceStates: Record<string, PriceState> = Object.fromEntries(
  Object.keys(BASE_RATES).map((sym) => [
    sym,
    { price: BASE_RATES[sym].price, history: [], trendScore: 0 },
  ])
);

let updateCounter = 0;

function volatilityFor(symbol: string): number {
  if (symbol.startsWith("NGN/USD") || symbol === "USD_NGN") return 0.003;
  if (symbol.startsWith("NGN/JPY") || symbol === "NGN_JPY") return 0.002;
  return 0.004;
}

function tickPrice(symbol: string): PriceData {
  const st = priceStates[symbol];
  if (!st) throw new Error(`Unknown pair: ${symbol}`);

  updateCounter++;
  const vol = volatilityFor(symbol);
  // Combine random walk with trend inertia
  const drift = st.trendScore * 0.0015;
  const noise = (Math.random() - 0.5) * 2 * vol;
  const newPrice = Math.max(0.01, st.price * (1 + drift + noise));

  st.history.push(newPrice);
  if (st.history.length > 60) st.history.shift();

  // Update trend score from recent history
  if (st.history.length >= 10) {
    const recent = st.history.slice(-10);
    const gains = recent.slice(1).map((v, i) => v - recent[i]);
    st.trendScore = Math.max(-1, Math.min(1, gains.reduce((a, b) => a + b, 0) / recent.length * 1000));
  }

  st.price = newPrice;

  const changePct =
    st.history.length >= 2
      ? ((newPrice - st.history[0]) / st.history[0]) * 100
      : 0;

  return {
    symbol,
    price: Number(newPrice.toFixed(4)),
    change24h: Number(changePct.toFixed(4)),
    high24h: Number(Math.max(...st.history).toFixed(4)),
    low24h: Number(Math.min(...st.history).toFixed(4)),
    trend: newPrice > st.history[0] ? "up" : st.history.length >= 2 && newPrice < st.history[0] ? "down" : "neutral",
  };
}

export function getAllPairs(): Record<string, PriceData> {
  const out: Record<string, PriceData> = {};
  for (const sym of Object.keys(BASE_RATES)) {
    out[sym] = tickPrice(sym);
  }
  return out;
}

export function getSinglePrice(symbol: string): PriceData {
  return tickPrice(symbol);
}

export function getFormatPair(symbol: string): string {
  const info = BASE_RATES[symbol];
  if (!info) return symbol;
  return `${info.base}/${info.quote}`;
}

export function getPipSize(symbol: string): number {
  const p: Record<string, number> = {
    NGN_USD: 0.02,
    NGN_EUR: 0.02,
    NGN_GBP: 0.03,
    NGN_JPY: 0.01,
    NGN_GNF: 0.005,
    NGN_XOF: 0.005,
    NGN_ZAR: 0.2,
    USD_NGN: 2,
    EUR_NGN: 2,
    GBP_NGN: 3,
  };
  return p[symbol] || 0.0001;
}
