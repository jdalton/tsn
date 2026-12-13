const t0 = Date.now();
console.log(typeof t0, t0 > 1.7e12);
const d = new Date(Date.UTC(2024, 1, 29, 13, 45, 7, 123));
console.log(d.toISOString(), d.getUTCDay(), d.getTime(), JSON.stringify({ d }));
const p = new Date("2025-12-31T23:59:59.999Z");
console.log(p.valueOf(), p.getUTCFullYear(), p.getUTCMonth(), isNaN(new Date("garbage").getTime()));
const e = new Date(0);
e.setUTCDate(45);
console.log(e.toISOString(), new Date(8.64e15 + 1).getTime());
class Money { cents: number; constructor(c: number) { this.cents = c; } toJSON(): string { return (this.cents / 100).toFixed(2); } }
class Item { name = "pen"; price = new Money(150); when = new Date(86400000); }
console.log(JSON.stringify([new Item(), { m: new Money(5) }]), JSON.stringify({ bad: new Date(NaN) }));
