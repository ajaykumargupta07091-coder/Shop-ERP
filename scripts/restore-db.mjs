import fs from "node:fs";
import path from "node:path";

const input = process.argv[2];
if (!input) {
  console.error("Usage: node scripts/restore-db.mjs <backup-file>");
  process.exit(1);
}
const source = path.resolve(input);
const target = path.resolve("prisma", "dev.db");
if (!fs.existsSync(source)) {
  console.error("Backup file not found.");
  process.exit(1);
}
fs.copyFileSync(source, target);
console.log(`Restored database from ${source}`);
