import * as schema from "./schema";

let _db: ReturnType<typeof import("@kilocode/app-builder-db").createDatabase> | null = null;

export function getDb() {
  if (!_db) {
    const { createDatabase } = require("@kilocode/app-builder-db");
    _db = createDatabase(schema);
  }
  return _db;
}

export { accounts, botConfig, botStats, priceHistory, trades, tradingPairs } from "./schema";

const db = new Proxy({} as ReturnType<typeof import("@kilocode/app-builder-db").createDatabase>, {
  get(_, prop: string) {
    const d = getDb();
    return (d as any)[prop];
  },
});

export { db };
