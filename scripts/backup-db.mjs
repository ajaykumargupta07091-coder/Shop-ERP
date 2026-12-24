import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const backupDir = path.resolve("backups");
fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = path.join(backupDir, `supabase-${stamp}.sql`);

execFileSync("pg_dump", ["--dbname", databaseUrl, "--file", target, "--no-owner", "--no-acl"], {
  stdio: "inherit",
});

console.log(`Backup created: ${target}`);
