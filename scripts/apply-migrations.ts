/**
 * apply-migrations.ts
 *
 * This script does NOT auto-apply migrations programmatically.
 * The Supabase JS client does not expose a generic SQL execution endpoint
 * over the Data API (RPC exec_sql is not available by default).
 *
 * HOW TO APPLY MIGRATIONS — choose one method:
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * METHOD A: Supabase Dashboard (recommended for V1 / solo dev)
 * ─────────────────────────────────────────────────────────────────────────────
 *   1. Open: https://lzmqmmlxhuqhhepehvdq.supabase.co
 *   2. Go to: Database → SQL Editor → New query
 *   3. Paste and run each file IN ORDER:
 *        supabase/migrations/0001_init.sql
 *        supabase/migrations/0002_rls.sql
 *        supabase/migrations/0003_triggers.sql
 *   4. Verify in Table Editor that all tables are created.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * METHOD B: Supabase CLI (install first: npm install -g supabase)
 * ─────────────────────────────────────────────────────────────────────────────
 *   npx supabase login
 *   npx supabase link --project-ref lzmqmmlxhuqhhepehvdq
 *   npx supabase db push
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHAT THIS FILE DOES INSTEAD:
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads all migration files and prints them in order with clear separators,
 * so you can copy-paste into the Supabase SQL Editor in one go.
 */

import { readFileSync, readdirSync } from "fs";
import { join, resolve } from "path";

const migrationsDir = resolve(__dirname, "../supabase/migrations");

const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort(); // lexicographic sort preserves 0001, 0002, 0003 order

if (files.length === 0) {
  console.error("No migration files found in supabase/migrations/");
  process.exit(1);
}

console.log("=".repeat(80));
console.log("COFFEE ROASTERY PLATFORM — MIGRATION BUNDLE");
console.log(`Generated: ${new Date().toISOString()}`);
console.log("=".repeat(80));
console.log("");
console.log("Copy everything below and paste into Supabase SQL Editor:");
console.log("");

for (const file of files) {
  const filePath = join(migrationsDir, file);
  const content = readFileSync(filePath, "utf-8");

  console.log(`-- ${"─".repeat(76)}`);
  console.log(`-- FILE: ${file}`);
  console.log(`-- ${"─".repeat(76)}`);
  console.log(content);
  console.log("");
}

console.log("=".repeat(80));
console.log("END OF MIGRATIONS");
console.log("=".repeat(80));
