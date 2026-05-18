CREATE TABLE `accounts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`balance` real DEFAULT 1000000 NOT NULL,
	`currency` text DEFAULT 'NGN' NOT NULL,
	`net_profit` real DEFAULT 0 NOT NULL,
	`total_trades` integer DEFAULT 0 NOT NULL,
	`winning_trades` integer DEFAULT 0 NOT NULL,
	`losing_trades` integer DEFAULT 0 NOT NULL,
	`created_at` integer
);
--> statement-breakpoint
CREATE TABLE `bot_config` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`is_active` integer DEFAULT false NOT NULL,
	`max_open_positions` integer DEFAULT 5 NOT NULL,
	`loss_threshold` real DEFAULT 0.02 NOT NULL,
	`profit_target` real DEFAULT 0.04 NOT NULL,
	`lot_size` real DEFAULT 0.1 NOT NULL,
	`trade_interval_ms` integer DEFAULT 5000 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `bot_stats` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`total_signals` integer DEFAULT 0 NOT NULL,
	`profitable_trades` integer DEFAULT 0 NOT NULL,
	`losing_trades` integer DEFAULT 0 NOT NULL,
	`total_profit` real DEFAULT 0 NOT NULL,
	`total_loss` real DEFAULT 0 NOT NULL,
	`last_signal_at` integer
);
--> statement-breakpoint
CREATE TABLE `price_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pair_symbol` text NOT NULL,
	`price` real NOT NULL,
	`timestamp` integer
);
--> statement-breakpoint
CREATE TABLE `trades` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`pair_symbol` text NOT NULL,
	`direction` text NOT NULL,
	`lot_size` real NOT NULL,
	`open_price` real NOT NULL,
	`close_price` real,
	`profit_loss` real,
	`status` text DEFAULT 'OPEN' NOT NULL,
	`opened_at` integer,
	`closed_at` integer
);
--> statement-breakpoint
CREATE TABLE `trading_pairs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`symbol` text NOT NULL,
	`base_currency` text NOT NULL,
	`quote_currency` text NOT NULL,
	`min_lot_size` real DEFAULT 0.01 NOT NULL,
	`max_lot_size` real DEFAULT 10 NOT NULL,
	`pip_size` real DEFAULT 0.0001 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trading_pairs_symbol_unique` ON `trading_pairs` (`symbol`);