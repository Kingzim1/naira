"use client";

import { useState, useEffect, useCallback, useRef } from "react";

/* ────────────────────────────────────────────────────────────
   Types
──────────────────────────────────────────────────────────── */
interface Account {
  balance: number;
  netProfit: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
}

interface Pair {
  symbol: string;
  display: string;
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  trend: "up" | "down" | "neutral";
  pipSize: number;
  isActive: boolean;
}

interface TradeRow {
  id: number;
  pairSymbol: string;
  direction: "BUY" | "SELL";
  lotSize: number;
  openPrice: number;
  closePrice: number | null;
  profitLoss: number | null;
  status: string;
  openedAt: string;
  closedAt: string | null;
}

interface BotStatus {
  isActive: boolean;
  config: {
    maxOpenPositions: number;
    lossThreshold: number;
    profitTarget: number;
    lotSize: number;
  } | null;
  stats: {
    totalSignals: number;
    profitableTrades: number;
    losingTrades: number;
    totalProfit: number;
    totalLoss: number;
    lastSignalAt: string | null;
  } | null;
  openTradesCount: number;
}

/* ────────────────────────────────────────────────────────────
   Helpers
──────────────────────────────────────────────────────────── */
const API = (p: string) => `/api${p}`;

function fmt(n: number, d = 2) {
  return Number(n).toLocaleString("en-NG", { minimumFractionDigits: d, maximumFractionDigits: d });
}

const NGN_PAIRS_SYMBOLS = [
  "NGN_USD","NGN_EUR","NGN_GBP","NGN_JPY","NGN_GNF","NGN_XOF","NGN_ZAR","USD_NGN","EUR_NGN","GBP_NGN",
];

/* ────────────────────────────────────────────────────────────
   Components
──────────────────────────────────────────────────────────── */

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: "green" | "red" | "yellow" | "cyan" }) {
  const colors: Record<string, string> = {
    green: "from-emerald-500/20 to-emerald-600/5 border-emerald-500/30 text-emerald-400",
    red: "from-rose-500/20 to-rose-600/5 border-rose-500/30 text-rose-400",
    yellow: "from-amber-500/20 to-amber-600/5 border-amber-500/30 text-amber-400",
    cyan: "from-cyan-500/20 to-cyan-600/5 border-cyan-500/30 text-cyan-400",
  };
  const c = colors[accent ?? "cyan"];
  return (
    <div className={`bg-gradient-to-br ${c.split(" ").slice(0, 2).join(" ")} border ${c.split(" ").slice(2, 5).join(" ")} rounded-xl p-4`}>
      <p className="text-xs text-neutral-500 uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs mt-1 text-neutral-400">{sub}</p>}
    </div>
  );
}

function PriceRow({ p }: { p: Pair }) {
  const isUp = p.change24h >= 0;
  const isDown = p.change24h < 0;
  return (
    <tr className="border-b border-neutral-800 hover:bg-neutral-800/50 transition-colors">
      <td className="px-4 py-3 text-sm font-semibold text-neutral-100">{p.display}</td>
      <td className="px-4 py-3 text-right font-mono text-sm text-neutral-200">{fmt(p.price, 4)}</td>
      <td className={`px-4 py-3 text-right font-mono text-sm ${isUp ? "text-emerald-400" : "text-rose-400"}`}>
        {isUp ? "+" : ""}{fmt(p.change24h, 4)}%
      </td>
      <td className="px-4 py-3 text-right font-mono text-xs text-neutral-500">{fmt(p.high24h, 4)}</td>
      <td className="px-4 py-3 text-right font-mono text-xs text-neutral-500">{fmt(p.low24h, 4)}</td>
      <td className="px-4 py-3">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold
          ${p.trend === "up" ? "bg-emerald-500/15 text-emerald-400" :
            p.trend === "down" ? "bg-rose-500/15 text-rose-400" : "bg-neutral-700 text-neutral-400"}`}>
          {p.trend === "up" ? "▲" : p.trend === "down" ? "▼" : "—"}
          {p.trend}
        </span>
      </td>
    </tr>
  );
}

function TradeRow({ t }: { t: TradeRow }) {
  const tradeProfit = t.profitLoss ?? 0;
  const isProfit = tradeProfit >= 0;
  const dirColor = t.direction === "BUY" ? "text-emerald-400 bg-emerald-500/15" : "text-rose-400 bg-rose-500/15";
  const statusColor = t.status === "OPEN"
    ? "text-cyan-400 bg-cyan-500/15"
    : t.status === "CLOSED_PROFIT"
      ? "text-emerald-400 bg-emerald-500/15"
      : "text-rose-400 bg-rose-500/15";

  return (
    <tr className="border-b border-neutral-800 hover:bg-neutral-800/40 transition-colors">
      <td className="px-4 py-3 font-mono text-xs text-neutral-400">#{t.id}</td>
      <td className="px-4 py-3 font-semibold text-sm text-neutral-100">{t.pairSymbol}</td>
      <td className="px-4 py-3">
        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${dirColor}`}>
          {t.direction}
        </span>
      </td>
      <td className="px-4 py-3 font-mono text-sm text-neutral-300">{fmt(t.lotSize, 2)}</td>
      <td className="px-4 py-3 font-mono text-xs text-neutral-400">{fmt(t.openPrice, 4)}</td>
      {t.closePrice !== null && (
        <>
          <td className="px-4 py-3 font-mono text-xs text-neutral-400">{fmt(t.closePrice, 4)}</td>
          <td className={`px-4 py-3 font-mono text-sm font-bold ${isProfit ? "text-emerald-400" : "text-rose-400"}`}>
            {isProfit ? "+" : ""}₦{fmt(Math.abs(tradeProfit))}
          </td>
        </>
      )}
      <td className="px-4 py-3">
        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusColor}`}>
          {t.status === "OPEN" ? "OPEN" : t.status.replace("CLOSED_", "")}
        </span>
      </td>
      <td className="px-4 py-3 font-mono text-xs text-neutral-500">
        {new Date(t.openedAt).toLocaleTimeString()}
      </td>
    </tr>
  );
}

/* ────────────────────────────────────────────────────────────
   Page
──────────────────────────────────────────────────────────── */
export default function TradingDashboard() {
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [account, setAccount] = useState<Account>({
    balance: 0, netProfit: 0, totalTrades: 0, winningTrades: 0, losingTrades: 0, winRate: 0,
  });
  const [trades, setTrades] = useState<TradeRow[]>([]);
  const [botStatus, setBotStatus] = useState<BotStatus>({
    isActive: false, config: null, stats: null, openTradesCount: 0,
  });
  const [botLog, setBotLog] = useState<string[]>([]);

  const [selectedPair, setSelectedPair] = useState("NGN_USD");
  const [direction, setDirection] = useState<"BUY" | "SELL">("BUY");
  const [lotSize, setLotSize] = useState(0.1);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seeded, setSeeded] = useState(false);

  const pollRef = useRef<number>(0);

  /* ── fetch helpers ── */
  const fetchPairs = useCallback(async () => {
    const r = await fetch(API("/pairs"));
    if (r.ok) { const d = await r.json(); setPairs(d.pairs); }
  }, []);

  const fetchBalance = useCallback(async () => {
    const r = await fetch(API("/balance"));
    if (r.ok) {
      const d = await r.json();
      setAccount({
        balance: d.balance,
        netProfit: d.netProfit,
        totalTrades: d.totalTrades,
        winningTrades: d.winningTrades,
        losingTrades: d.losingTrades,
        winRate: d.winRate,
      });
      if (d.closedTrades) setTrades(d.closedTrades);
      if (d.openTrades) {
        setTrades((prev) => {
          const merged = [...d.openTrades, ...prev];
          const seen = new Set<number>();
          return merged.filter((t) => { if (seen.has(t.id)) return false; seen.add(t.id); return true; }).slice(0, 30);
        });
      }
    }
  }, []);

  const fetchBotStatus = useCallback(async () => {
    const r = await fetch(API("/bot/status"));
    if (r.ok) { const d = await r.json(); setBotStatus(d); }
  }, []);

  const fetchTrades = useCallback(async () => {
    const r = await fetch(API("/trades?status=CLOSED_PROFIT&status=CLOSED_LOSS"));
    if (r.ok) { const d = await r.json(); setTrades(d.trades); }
  }, []);

  /* ── actions ── */
  const handleSeed = async () => {
    setIsSeeding(true);
    await fetch(API("/seed"), { method: "POST" });
    await new Promise((r) => setTimeout(r, 600));
    setIsSeeding(false);
    setSeeded(true);
    await Promise.all([fetchPairs(), fetchBalance(), fetchBotStatus()]);
  };

  const handleOpenTrade = async () => {
    const r = await fetch(API("/trade"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ symbol: selectedPair, direction, lotSize, action: "open" }),
    });
    if (r.ok) {
      setBotLog((prev) => [...prev, `[MANUAL] Opened ${direction} ${selectedPair}`]);
      await Promise.all([fetchBalance(), fetchTrades()]);
    }
  };

  const handleCloseTrade = async (id: number) => {
    const r = await fetch(API("/trade"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tradeId: id, action: "close" }),
    });
    if (r.ok) {
      const d = await r.json();
      setBotLog((prev) => [...prev, `[MANUAL] Closed #${id}: ₦${fmt(d.pnl)}`]);
      await Promise.all([fetchBalance(), fetchTrades(), fetchBotStatus()]);
    }
  };

  const handleBotToggle = async () => {
    const r = await fetch(API("/bot/toggle"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ forceStart: !botStatus.isActive }),
    });
    if (r.ok) {
      const d = await r.json();
      setBotLog((prev) => [...prev, `[BOT] ${d.status === "active" ? "STARTED" : "STOPPED"}`]);
      await Promise.all([fetchBotStatus(), fetchBalance()]);
    }
  };

  const handleRunCycle = async () => {
    const r = await fetch(API("/bot/start"), { method: "POST" });
    if (r.ok) {
      const d = await r.json();
      setBotLog((prev) => [...prev, `[BOT] Cycle: closed ${d.closedTrades}, PnL ₦${fmt(d.netPnl)}`]);
      await Promise.all([fetchBotStatus(), fetchBalance(), fetchTrades()]);
    }
  };

  /* ── polling ── */
  useEffect(() => {
    const tick = async () => {
      if (seeded) await Promise.all([fetchPairs(), fetchBalance(), fetchBotStatus(), fetchTrades()]);
    };
    pollRef.current = window.setInterval(tick, 3500);
    return () => clearInterval(pollRef.current);
  }, [seeded, fetchPairs, fetchBalance, fetchBotStatus, fetchTrades]);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans">
      {/* ── Header ── */}
      <header className="border-b border-neutral-800 bg-neutral-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-600 flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/>
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Naira AI Forex</h1>
              <p className="text-xs text-neutral-500">AI-Powered Trading Platform</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border ${
              botStatus.isActive
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400 animate-pulse"
                : "bg-neutral-800 border-neutral-700 text-neutral-500"
            }`}>
              <span className={`w-2 h-2 rounded-full ${botStatus.isActive ? "bg-emerald-400 animate-ping" : "bg-neutral-600"}`} />
              {botStatus.isActive ? "BOT ACTIVE" : "BOT STOPPED"}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* ── Setup Banner ── */}
        {!seeded && (
          <div className="border border-cyan-500/30 bg-cyan-500/10 rounded-xl p-6 text-center">
            <p className="text-neutral-300 mb-4">Initialize the trading account before trading.</p>
            <button
              onClick={handleSeed}
              disabled={isSeeding}
              className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-emerald-600 text-white font-bold rounded-xl hover:from-cyan-400 hover:to-emerald-500 transition-all disabled:opacity-50"
            >
              {isSeeding ? "Initializing..." : "Initialize Trading Platform"}
            </button>
          </div>
        )}

        {/* ── Balance Row ── */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Account Balance"
            value={`₦${fmt(account.balance)}`}
            accent="cyan"
          />
          <StatCard
            label="Net Profit/Loss"
            value={`₦${fmt(account.netProfit)}`}
            accent={account.netProfit >= 0 ? "green" : "red"}
            sub={account.netProfit >= 0 ? "↑ Profitable" : "↓ At Loss"}
          />
          <StatCard
            label="Win Rate"
            value={`${fmt(account.winRate, 1)}%`}
            accent={(account.winRate ?? 0) >= 50 ? "green" : "yellow"}
            sub={`${account.winningTrades} wins / ${account.losingTrades} losses`}
          />
          <StatCard
            label="Total Trades"
            value={`${account.totalTrades}`}
            accent="yellow"
            sub={`Open positions: ${botStatus.openTradesCount}`}
          />
        </section>

        {/* ── Bot Control + Manual Trade ── */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Bot Panel */}
          <div className="lg:col-span-2 bg-neutral-900/60 border border-neutral-800 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className={`p-2 rounded-lg ${botStatus.isActive ? "bg-emerald-500/20" : "bg-neutral-800"}`}>
                <svg className={`w-5 h-5 ${botStatus.isActive ? "text-emerald-400" : "text-neutral-500"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                </svg>
              </div>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider">AI Trading Bot</h2>
                <p className="text-xs text-neutral-500">Auto-detects NGN pair signals — stops at loss, captures profit</p>
              </div>
              <button
                onClick={handleBotToggle}
                disabled={!seeded}
                className={`ml-auto px-5 py-2 rounded-lg font-bold text-xs transition-all ${
                  botStatus.isActive
                    ? "bg-rose-500/20 border border-rose-500/40 text-rose-400 hover:bg-rose-500/30"
                    : "bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
                }`}
              >
                {botStatus.isActive ? "⏹ Stop Bot" : "▶ Start Bot"}
              </button>
            </div>

            {/* Bot Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {[
                ["Signals", botStatus.stats?.totalSignals ?? 0, "green"],
                ["Profitable", botStatus.stats?.profitableTrades ?? 0, "cyan"],
                ["Losses", botStatus.stats?.losingTrades ?? 0, "red"],
                ["Total Profit", `₦${fmt(botStatus.stats?.totalProfit ?? 0)}`, "emerald"],
              ].map(([l, v, color]) => (
                <div key={l as string} className="bg-neutral-800/60 rounded-lg p-3 text-center">
                  <p className="text-[10px] text-neutral-500 uppercase tracking-wider">{l}</p>
                  <p className={`text-lg font-bold mt-0.5 ${
                    color === "green" ? "text-emerald-400" :
                    color === "red" ? "text-rose-400" :
                    color === "cyan" ? "text-cyan-400" : "text-emerald-400"
                  }`}>{v}</p>
                </div>
              ))}
            </div>

            {/* Bot Config Readout */}
            {botStatus.config && (
              <div className="bg-neutral-800/60 rounded-lg p-4 space-y-2 text-xs font-mono text-neutral-400">
                <div className="flex justify-between">
                  <span>Max Open Positions</span><span className="text-neutral-200">{botStatus.config.maxOpenPositions}</span>
                </div>
                <div className="flex justify-between">
                  <span>Stop Loss Threshold</span><span className="text-rose-400">-{fmt(botStatus.config.lossThreshold * 100)}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Profit Target</span><span className="text-emerald-400">+{fmt(botStatus.config.profitTarget * 100)}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Lot Size / Trade</span><span className="text-neutral-200">{botStatus.config.lotSize} lots</span>
                </div>
              </div>
            )}

            {/* Manual cycle trigger */}
            <button
              onClick={handleRunCycle}
              disabled={!seeded}
              className="mt-4 w-full py-2.5 bg-gradient-to-r from-violet-500/20 to-purple-500/20 border border-violet-500/40 text-violet-300 rounded-lg font-bold text-xs hover:from-violet-500/30 hover:to-purple-500/30 transition-all disabled:opacity-40"
            >
              ⚡ Force Run AI Cycle (Stop Loss / Take Profit)
            </button>
          </div>

          {/* Manual Trade Panel */}
          <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider mb-4">Manual Trade</h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-neutral-500 block mb-1">NGN Pair</label>
                <select
                  value={selectedPair}
                  onChange={(e) => setSelectedPair(e.target.value)}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2.5 text-sm font-mono text-neutral-100 focus:border-cyan-500 focus:outline-none"
                >
                  {NGN_PAIRS_SYMBOLS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-neutral-500 block mb-1">Direction</label>
                <div className="flex gap-2">
                  {(["BUY", "SELL"] as const).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDirection(d)}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-all ${
                        direction === d
                          ? d === "BUY"
                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                            : "bg-rose-500/20 border-rose-500/40 text-rose-400"
                          : "bg-neutral-800 border-neutral-700 text-neutral-400 hover:border-neutral-600"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-neutral-500 block mb-1">Lot Size</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="10"
                  value={lotSize}
                  onChange={(e) => setLotSize(Number(e.target.value))}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2.5 text-sm font-mono text-neutral-100 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <button
                onClick={handleOpenTrade}
                disabled={!seeded}
                className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-xl hover:from-cyan-400 hover:to-blue-500 transition-all disabled:opacity-40"
              >
                Open {direction} Trade
              </button>
            </div>
          </div>
        </section>

        {/* ── Live Prices ── */}
        <section className="bg-neutral-900/60 border border-neutral-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider">Live NGN Forex Rates</h2>
            <span className="text-xs text-neutral-500 font-mono">
              {pairs.length > 0 ? `Last update: ${new Date().toLocaleTimeString()}` : "Loading..."}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-neutral-800/80">
                <tr>
                  {["Pair", "Price (₦)", "24h %", "High", "Low", "Trend"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pairs.length > 0 ? (
                  pairs.map((p) => <PriceRow key={p.symbol} p={p} />)
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-neutral-500">
                      Loading pair data...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Trades & History ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Open Trades */}
          <section className="bg-neutral-900/60 border border-neutral-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider">Open Positions</h2>
              <span className="text-xs text-cyan-400 font-mono">{botStatus.openTradesCount} active</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-neutral-800/80">
                  <tr>
                    {["#", "Pair", "Dir", "Lots", "Open @", "Close @", "P/L", "Status", "Opened"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {trades.filter(t => t.status === "OPEN").length > 0 ? (
                    trades.filter(t => t.status === "OPEN").map((t) => (
                      <TradeRow key={`open-${t.id}`} t={t} />
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-neutral-600 text-sm">
                        No open positions
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Trade History */}
          <section className="bg-neutral-900/60 border border-neutral-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-800">
              <h2 className="text-sm font-bold uppercase tracking-wider">Trade History</h2>
            </div>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full">
                <thead className="bg-neutral-800/80 sticky top-0">
                  <tr>
                    {["#", "Pair", "Dir", "Lots", "Open @", "Close @", "P/L", "Result", "Closed @"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {trades.length > 0 ? (
                    trades.slice(0, 30).map((t) => <TradeRow key={`hist-${t.id}`} t={t} />)
                  ) : (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-neutral-600 text-sm">
                        No trade history yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* ── Bot Log ── */}
        <section className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider mb-3">Bot Activity Log</h2>
          <div className="bg-black/40 rounded-lg p-4 font-mono text-xs space-y-1 max-h-48 overflow-y-auto">
            {botLog.length === 0 ? (
              <p className="text-neutral-600">Waiting for activity...</p>
            ) : (
              botLog.map((l, i) => (
                <p key={i} className="text-neutral-400">
                  <span className="text-neutral-600 mr-2">
                    {new Date().toLocaleTimeString()}
                  </span>
                  {l}
                </p>
              ))
            )}
          </div>
        </section>

      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-neutral-800 py-6 text-center text-xs text-neutral-600">
        Naira AI Forex Platform · NGN Base Currency · Simulated rates for demo purposes
      </footer>
    </div>
  );
}
