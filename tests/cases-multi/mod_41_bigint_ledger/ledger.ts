import { type Entry, LIMIT, add, format, parseAmount } from "./money.ts";

export class Ledger {
  private entries: Entry[] = [];
  private byWho = new Map<string, bigint>();
  post(who: string, amount: string): void {
    const cents = parseAmount(amount);
    const e: Entry = { who, cents };
    this.entries.push(e);
    this.byWho.set(who, (this.byWho.get(who) ?? 0n) + cents);
    add(e);
  }
  balance(who: string): bigint {
    return this.byWho.get(who) ?? 0n;
  }
  overLimit(): string[] {
    const out: string[] = [];
    for (const [who, cents] of this.byWho) if (cents >= LIMIT) out.push(`${who}=${format(cents)}`);
    return out;
  }
  largest(): Entry {
    let best = this.entries[0];
    for (const e of this.entries) if (e.cents > best.cents) best = e;
    return best;
  }
}
