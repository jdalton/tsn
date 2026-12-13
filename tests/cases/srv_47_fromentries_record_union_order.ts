// Before codegen/ordrec.rs this printed the keys in the struct's order ({"bad_type":1,"other":1,"too_long":0}), silently unlike Node.
// Then the copy into the field's representation stopped at the first write (recconv.rs); now the fromEntries result is fresh (nobody else holds it), so it is copied (codegen/freshas.rs as_fresh_rec) and the copy is written freely.
// `Object.fromEntries(KEYS.map((k) => [k, 0])) as Record<K, number>` (K a finite union of string literals) stored in a class field and
const REASONS = ["too_long", "bad_type", "other"] as const;
type Reason = (typeof REASONS)[number];
class Sink {
	private readonly byReason: Record<Reason, number> = Object.fromEntries(REASONS.map((r) => [r, 0])) as Record<Reason, number>;
	drop(r: Reason): void {
		this.byReason[r] = this.byReason[r] + 1;
	}
	report(): string {
		return JSON.stringify(this.byReason);
	}
}
const s = new Sink();
s.drop("other");
s.drop("bad_type");
console.log(s.report());
