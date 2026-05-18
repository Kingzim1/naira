import { defineConfig } from "drizzle-kit";

const config = defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "sqlite",
});

export default config;
