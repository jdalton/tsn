// Function values compared by "is it the same one" (===, !==): filtering oneself out of the list when unsubscribing (mini-agent's Emitter.subscribe is written this way).
// Executing the same arrow function expression twice yields two different functions; a nullable function is compared with null / undefined.
type Listener = (n: number) => void;

class Emitter {
  private listeners: Listener[] = [];
  subscribe(fn: Listener): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }
  emit(n: number): void {
    for (const l of this.listeners) l(n);
  }
  get size(): number {
    return this.listeners.length;
  }
}

const e = new Emitter();
const log: string[] = [];
const offA = e.subscribe((n) => log.push("a" + n));
const make = () => (n: number) => log.push("m" + n);
const m1 = make();
const m2 = make();
console.log(m1 === m2, m1 === m1, m1 !== m2);
const offM1 = e.subscribe(m1);
e.subscribe(m2);
e.emit(1);
offM1();
e.emit(2);
offA();
e.emit(3);
console.log(log.join(","), e.size);

let maybe: Listener | null = null;
console.log(maybe === null, maybe === m1);
maybe = m1;
console.log(maybe === m1, maybe === m2, maybe !== null);
const u: Listener | undefined = log.length > 0 ? m2 : undefined;
console.log(u === m2, u === maybe, u === undefined);
