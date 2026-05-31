import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

// Support Supabase connection string or traditional DATABASE_URL.
const connectionString =
  process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL ?? process.env.SUPABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL or SUPABASE_DB_URL must be set. For Supabase, set SUPABASE_DB_URL to the project's Postgres connection string.",
  );
}

// Enable SSL automatically for Supabase-hosted Postgres or when explicitly requested.
const useSsl = /supabase\.co/.test(connectionString) ||
  process.env.SUPABASE_SSL === "true" ||
  process.env.PGSSLMODE === "require";

export const pool = new Pool({
  connectionString,
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
});

export const db = drizzle(pool, { schema });

export * from "./schema";
