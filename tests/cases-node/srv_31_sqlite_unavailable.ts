// node:sqlite is not implemented by tsn: opening a database throws TsnUnsupportedError, which a guarded open catches
// message, so the case prints what both agree on: whether the open throws an Error, and the fallback taken.
import { DatabaseSync } from "node:sqlite";

function openLedger(path: string): DatabaseSync | undefined {
  try {
    const db = new DatabaseSync(path);
    return db;
  } catch (e) {
    console.log("open failed:", e instanceof Error);
    return undefined;
  }
}

const db = openLedger("/nonexistent-dir-xyz/ledger.db");
console.log(db === undefined ? "fallback" : "opened");
