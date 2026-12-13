// A class field initialized with `new X({ m: (a) => this.f(a) })` where X takes an interface declaring *methods* (`m(a): R`) and the
// core.ts workerHandBack, agentProcessManager.ts activitySink).
interface Deps {
  progress(id: string): number;
  now(): number;
  label?(): string;
}
class Drains {
  private readonly deps: Deps;
  constructor(deps: Deps) {
    this.deps = deps;
  }
  run(id: string): number {
    const label = this.deps.label ? this.deps.label() : "-";
    return this.deps.progress(id) + this.deps.now() + label.length;
  }
}
class Host {
  private readonly k = 3;
  private readonly drain = new Drains({
    progress: (id) => this.calc(id),
    now: () => this.k,
  });
  private readonly named = new Drains({
    progress: (id) => this.calc(id) * 2,
    now: () => this.k,
    label: () => "named" + this.k,
  });
  // a function expression has its own `this`: the literal it is called on, not the instance
  private readonly own = new Drains({
    progress: (id) => this.calc(id),
    now: function () {
      return this.label === undefined ? 100 : 200;
    },
  });
  private calc(id: string): number {
    return id.length * this.k;
  }
  go(): void {
    console.log(this.drain.run("abcd"), this.named.run("ab"), this.own.run("a"));
  }
}
new Host().go();
