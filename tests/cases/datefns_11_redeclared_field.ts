// date-fns parse's Parser: fields declared in the abstract base class and redeclared in each subclass with a narrower type
abstract class Parser<V> {
  public abstract incompatibleTokens: string[] | "*";
  public abstract priority: number;
  public subPriority?: number;
  run(s: string): { value: V; priority: number; sub: number | undefined; tokens: string } {
    const toks = this.incompatibleTokens === "*" ? "ALL" : this.incompatibleTokens.join(",");
    return { value: this.parse(s), priority: this.priority, sub: this.subPriority, tokens: toks };
  }
  protected abstract parse(s: string): V;
}
class YearParser extends Parser<number> {
  priority = 130;
  incompatibleTokens = ["Y", "R", "u"];
  parse(s: string): number {
    return parseInt(s, 10);
  }
}
class TimestampParser extends Parser<string> {
  priority = 40;
  subPriority = 1;
  incompatibleTokens = "*" as const;
  parse(s: string): string {
    return s.toUpperCase();
  }
}
const y = new YearParser();
console.log(JSON.stringify(y.run("2021")), y.incompatibleTokens.length, y.incompatibleTokens[1]);
const t = new TimestampParser();
console.log(JSON.stringify(t.run("abc")), t.incompatibleTokens, t.subPriority);
console.log(y.priority, t.priority, y.subPriority ?? "-", t.subPriority ?? "-");
