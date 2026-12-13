// Test storing regexes in class fields: a scanner that extracts fragments one by one by pattern, with counting and reset.
class Scanner {
  private re: RegExp;
  private src: string;
  count: number = 0;

  constructor(src: string, re: RegExp) {
    this.src = src;
    this.re = re;
  }

  next(): string | null {
    const m = this.re.exec(this.src);
    if (m === null) {
      return null;
    }
    this.count++;
    return m[0];
  }

  rest(): string[] {
    const out: string[] = [];
    let t = this.next();
    while (t !== null) {
      out.push(t);
      t = this.next();
    }
    return out;
  }

  reset(): void {
    this.re.lastIndex = 0;
  }

  get pos(): number {
    return this.re.lastIndex;
  }
}

const sc = new Scanner("alpha=1; beta=22; gamma=333; delta", /[a-z]+=\d+/g);
console.log(sc.next(), sc.pos);
console.log(sc.next(), sc.pos);
console.log(sc.rest().join("|"), sc.pos, sc.count);
console.log(sc.next(), sc.pos);
sc.reset();
console.log(sc.rest().length, sc.count);

// Two scanners each have their own regex object and do not affect each other.
function mkWordRe(): RegExp {
  return /\w+/g;
}
const a = new Scanner("one two three", mkWordRe());
const b = new Scanner("uno dos", mkWordRe());
console.log(a.next(), b.next(), a.next(), b.next(), a.next(), b.next());
console.log(a.pos, b.pos, a.count, b.count);
