// Test a static factory method and a static read-only rate table: generate shipping quotes by weight range.
class Freight {
  static readonly limits: number[] = [500, 2000, 10000];
  static readonly rates: number[] = [900, 700, 520, 400];
  static readonly zoneFactor: number[] = [100, 130, 175];

  readonly weightG: number;
  readonly zone: number;
  readonly cents: number;

  constructor(weightG: number, zone: number, cents: number) {
    this.weightG = weightG;
    this.zone = zone;
    this.cents = cents;
  }

  static quote(weightG: number, zone: number): Freight {
    const w = weightG < 1 ? 1 : Math.round(weightG);
    let band = 0;
    while (band < Freight.limits.length && w > Freight.limits[band]) band += 1;
    const rate = Freight.rates[band];
    const factor = zone >= 0 && zone < Freight.zoneFactor.length ? Freight.zoneFactor[zone] : 100;
    const cents = Math.round((w * rate * factor) / 100000);
    return new Freight(w, zone, cents);
  }

  static total(quotes: Freight[]): number {
    let sum = 0;
    for (const q of quotes) sum += q.cents;
    return sum;
  }

  static heaviest(quotes: Freight[]): Freight {
    let best = quotes[0];
    for (const q of quotes) if (q.weightG > best.weightG) best = q;
    return best;
  }

  label(): string {
    return "w" + this.weightG + " z" + this.zone + " " + this.cents + "c";
  }
}

const quotes: Freight[] = [];
let totalWeight = 0;
for (let i = 0; i < 16; i++) {
  const weight = 120 + i * 830;
  const zone = i % 4;
  const q = Freight.quote(weight, zone);
  quotes.push(q);
  totalWeight += q.weightG;
  console.log(q.label());
}
const heavy = Freight.heaviest(quotes);
console.log("count", quotes.length, "totalWeight", totalWeight, "totalCents", Freight.total(quotes));
console.log("heaviest", heavy.label(), "limits", Freight.limits.length, "rates", Freight.rates.length);
console.log("zero", Freight.quote(0, 9).label(), "badZone", Freight.quote(50, -1).label());
