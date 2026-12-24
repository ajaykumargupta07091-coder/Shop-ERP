import fs from "node:fs";
import path from "node:path";

const source = path.resolve("prisma", "dev.db");
const backupDir = path.resolve("backups");
fs.mkdirSync(backupDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = path.join(backupDir, `dev-${stamp}.db`);
fs.copyFileSync(source, target);
console.log(`Backup created: ${target}`);
