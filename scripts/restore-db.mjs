import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const input = process.argv[2];
if (!input) {
  console.error("Usage: node scripts/restore-db.mjs <backup-file>");
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const source = path.resolve(input);
if (!fs.existsSync(source)) {
  console.error("Backup file not found.");
  process.exit(1);
}

execFileSync("psql", ["--dbname", databaseUrl, "--file", source], {
  stdio: "inherit",
});

console.log(`Restored database from ${source}`);
