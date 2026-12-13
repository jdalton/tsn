// Methods that only read/write fields and do not allocate do not emit mark/release (src/codegen/nomark.rs): htmlparser2's Tokenizer.shouldContinue,
// small methods like fastForwardTo that are called for every character. Reading a field, calling a method that also does not allocate, and charCodeAt on a string do not count as "might call
// a function that leaves its result in the caller's region"; calling such a method (mk), reading a getter, and calling a method overridden by a subclass or shadowed by a function on the instance still need a mark as before.
class Tok {
  buffer = "";
  index = 0;
  offset = 0;
  running = true;
  hits = 0;
  private sectionStart = 0;
  constructor(s: string) { this.buffer = s; }
  shouldContinue(): boolean { return this.index < this.buffer.length + this.offset && this.running; }
  private isTagStart(c: number): boolean { return (c | 0x20) >= 0x61 && (c | 0x20) <= 0x7a; }
  fastForwardTo(c: number): boolean {
    while (++this.index < this.buffer.length + this.offset) {
      if (this.buffer.charCodeAt(this.index - this.offset) === c) return true;
    }
    this.index = this.buffer.length + this.offset - 1;
    return false;
  }
  step(): void {
    const c = this.buffer.charCodeAt(this.index - this.offset);
    if (c === 60 && this.isTagStart(this.buffer.charCodeAt(this.index + 1 - this.offset))) { this.hits++; this.sectionStart = this.index; }
    else if (c === 38) this.fastForwardTo(59);
  }
  run(): number {
    while (this.shouldContinue()) { this.step(); this.index++; }
    return this.hits + this.sectionStart;
  }
  // Returns a new array: the result stays in the caller's region.
  mk(): number[] { return [this.index, this.hits]; }
  // Calls mk: needs its own mark.
  viaMk(): number { return this.mk().length + this.hits; }
  get doubled(): number[] { return [this.hits, this.hits]; }
  viaGetter(): number { return this.doubled.length; }
  over(): number { return this.hits; }
  viaOver(): number { return this.over() + 1; }
}
class Tok2 extends Tok {
  over(): number { const t = [this.hits, 1, 2]; return t.length; }
}
const doc = "<a href='x'>text &amp; more</a><b>é😀</b>".repeat(200);
const t = new Tok(doc);
console.log(t.run(), t.index, t.hits);
let acc = 0;
for (let i = 0; i < 2000; i++) acc += t.viaMk() + t.viaGetter() + t.viaOver();
const t2: Tok = new Tok2("<x>");
for (let i = 0; i < 2000; i++) acc += t2.viaOver() + t2.viaMk();
console.log(acc, t2.run());
