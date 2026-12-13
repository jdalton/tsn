// Ledger module: records the details and outcome of each transfer, aggregates incoming and outgoing amounts by account, and generates report rows.
import { formatMoney } from "./account.ts";

export interface LedgerEntry {
  seq: number;
  fromId: string;
  toId: string;
  amountCents: number;
  ok: boolean;
  memo: string;
}

export class Ledger {
  entries: LedgerEntry[];
  nextSeq: number;

  constructor() {
    this.entries = [];
    this.nextSeq = 1;
  }

  record(fromId: string, toId: string, amountCents: number, ok: boolean, memo: string): LedgerEntry {
    const entry: LedgerEntry = {
      seq: this.nextSeq,
      fromId,
      toId,
      amountCents,
      ok,
      memo,
    };
    this.nextSeq += 1;
    this.entries.push(entry);
    return entry;
  }

  successCount(): number {
    let count = 0;
    for (const entry of this.entries) {
      if (entry.ok) count += 1;
    }
    return count;
  }

  failedCount(): number {
    let count = 0;
    for (const entry of this.entries) {
      if (!entry.ok) count += 1;
    }
    return count;
  }

  volumeCents(): number {
    let total = 0;
    for (const entry of this.entries) {
      if (entry.ok) total += entry.amountCents;
    }
    return total;
  }

  netOf(accountId: string): number {
    let net = 0;
    for (const entry of this.entries) {
      if (!entry.ok) continue;
      if (entry.fromId === accountId) net -= entry.amountCents;
      if (entry.toId === accountId) net += entry.amountCents;
    }
    return net;
  }

  formatEntry(entry: LedgerEntry): string {
    const flag = entry.ok ? "成功" : "失败";
    return (
      "#" +
      entry.seq +
      " " +
      entry.fromId +
      " -> " +
      entry.toId +
      " " +
      formatMoney(entry.amountCents) +
      " " +
      flag +
      " " +
      entry.memo
    );
  }
}
