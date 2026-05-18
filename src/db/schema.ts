import {
  sqliteTable,
  text,
  integer,
  real,
} from "drizzle-orm/sqlite-core";

export const accounts = sqliteTable("accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  balance: real("balance").notNull().default(1_000_000),
  currency: text("currency", { enum: ["NGN"] }).notNull().default("NGN"),
  netProfit: real("net_profit").notNull().default(0),
  totalTrades: integer("total_trades").notNull().default(0),
  winningTrades: integer("winning_trades").notNull().default(0),
  losingTrades: integer("losing_trades").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const tradingPairs = sqliteTable("trading_pairs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  symbol: text("symbol").notNull().unique(),
  baseCurrency: text("base_currency").notNull(),
  quoteCurrency: text("quote_currency").notNull(),
  minLotSize: real("min_lot_size").notNull().default(0.01),
  maxLotSize: real("max_lot_size").notNull().default(10),
  pipSize: real("pip_size").notNull().default(0.0001),
});

export const trades = sqliteTable("trades", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pairSymbol: text("pair_symbol").notNull(),
  direction: text("direction", { enum: ["BUY", "SELL"] }).notNull(),
  lotSize: real("lot_size").notNull(),
  openPrice: real("open_price").notNull(),
  closePrice: real("close_price"),
  profitLoss: real("profit_loss"),
  status: text("status", { enum: ["OPEN", "CLOSED_LOSS", "CLOSED_PROFIT"] }).notNull().default("OPEN"),
  openedAt: integer("opened_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  closedAt: integer("closed_at", { mode: "timestamp" }),
});

export const botConfig = sqliteTable("bot_config", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(false),
  maxOpenPositions: integer("max_open_positions").notNull().default(5),
  lossThreshold: real("loss_threshold").notNull().default(0.02),
  profitTarget: real("profit_target").notNull().default(0.04),
  lotSize: real("lot_size").notNull().default(0.1),
  tradeIntervalMs: integer("trade_interval_ms").notNull().default(5000),
});

export const botStats = sqliteTable("bot_stats", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  totalSignals: integer("total_signals").notNull().default(0),
  profitableTrades: integer("profitable_trades").notNull().default(0),
  losingTrades: integer("losing_trades").notNull().default(0),
  totalProfit: real("total_profit").notNull().default(0),
  totalLoss: real("total_loss").notNull().default(0),
  lastSignalAt: integer("last_signal_at", { mode: "timestamp" }),
});

export const priceHistory = sqliteTable("price_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pairSymbol: text("pair_symbol").notNull(),
  price: real("price").notNull(),
  timestamp: integer("timestamp", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
