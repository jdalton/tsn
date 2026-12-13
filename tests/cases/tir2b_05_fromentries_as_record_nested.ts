const OUTCOMES = ["enospc", "eacces", "other"] as const;
type Outcome = (typeof OUTCOMES)[number];

class Sink {
	private readonly byReason: Record<Outcome, number> = Object.fromEntries(OUTCOMES.map((r) => [r, 0])) as Record<Outcome, number>;
	private readonly failures = {
		total: 0,
		byOutcome: Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Record<Outcome, number>,
		byCode: {} as Record<string, number>,
		lastOutcome: null as Outcome | null,
	};
	fail(o: Outcome, code: string): void {
		this.byReason[o] = this.byReason[o] + 2; // plain writes
		this.failures.total++;
		this.failures.byOutcome[o] = this.failures.byOutcome[o] + 1;
		this.failures.byCode[code] = (this.failures.byCode[code] ?? 0) + 1;
		this.failures.lastOutcome = o;
	}
	report(): string {
		return JSON.stringify({ byReason: this.byReason, failures: this.failures });
	}
}
const s = new Sink();
s.fail("eacces", "EACCES");
s.fail("other", "EIO");
s.fail("eacces", "EACCES");
console.log(s.report());
