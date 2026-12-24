import Database from "better-sqlite3";

const db = new Database("prisma/dev.db", { readonly: true });
const result = db.pragma("integrity_check");
console.log(JSON.stringify(result, null, 2));
db.close();
