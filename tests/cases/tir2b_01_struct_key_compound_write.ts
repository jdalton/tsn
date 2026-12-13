type Outcome = "enospc" | "eacces" | "other";

class Sink {
	private readonly byReason: Record<Outcome, number> = { enospc: 0, eacces: 0, other: 0 };
	private readonly failures = {
		total: 0,
		byOutcome: { enospc: 0, eacces: 0, other: 0 } as Record<Outcome, number>,
		lastOutcome: null as Outcome | null,
	};
	fail(o: Outcome): void {
		this.byReason[o] += 2;
		this.failures.total++;
		this.failures.byOutcome[o]++;
		this.failures.lastOutcome = o;
	}
	report(): string {
		return JSON.stringify({ byReason: this.byReason, failures: this.failures });
	}
}
const s = new Sink();
s.fail("eacces");
s.fail("other");
s.fail("eacces");
console.log(s.report());
