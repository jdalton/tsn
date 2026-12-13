// A switch / else-if chain on a value the compiler keeps as an integer (a state field, a char code, a counter) becomes one
// C switch (src/emit_c_switch.rs, IntCmp tests): the same cases taken, the default when none matches, fallthrough kept.
const enum S { Text = 1, Lt = 2, Name = 3, Attr = 4, Eq = 5, Val = 6, Close = 7, Comment = 8, Neg = -3 }

class Lexer {
  state: number = S.Text;
  index = 0;
  out: string[] = [];
  counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  constructor(public buf: string) {}
  run(): void {
    while (this.index < this.buf.length) {
      const c = this.buf.charCodeAt(this.index);
      switch (this.state) {
        case S.Text: if (c === 60) this.state = S.Lt; this.counts[1]++; break;
        case S.Lt: this.state = c === 33 ? S.Comment : c === 47 ? S.Close : S.Name; this.counts[2]++; break;
        case S.Name: if (c === 32) this.state = S.Attr; else if (c === 62) this.state = S.Text; this.counts[3]++; break;
        case S.Attr: if (c === 61) this.state = S.Eq; else if (c === 62) this.state = S.Text; this.counts[4]++; break;
        case S.Eq: this.state = S.Val; this.counts[5]++;
        // falls through
        case S.Val: if (c === 34 && this.counts[6]++ % 2 === 1) this.state = S.Attr; else if (c === 62) this.state = S.Text; break;
        case S.Close: if (c === 62) this.state = S.Text; this.counts[7]++; break;
        case S.Comment: if (c === 62) this.state = S.Text; this.counts[8]++; break;
        default: this.out.push("bad state " + this.state); this.state = S.Text;
      }
      this.index++;
    }
  }
}
const lx = new Lexer('<a href="x" id="y">text</a><!-- c --><br/>more<p class="z">t</p>');
lx.run();
console.log(lx.counts.join(","), lx.out.length);
const l2 = new Lexer("<x>");
l2.state = 42; // no case: default
l2.run();
console.log(l2.out.join("|"), l2.state);
const l3 = new Lexer("ab");
l3.state = S.Neg; // a negative constant that no case names
l3.run();
console.log(l3.out.join("|"));

// an else-if chain on an integer local, with a negative and a zero case
function classify(n: number): string {
  let k = n | 0;
  if (k === 0) return "zero";
  else if (k === -1) return "minus one";
  else if (k === 7) return "seven";
  else if (k === 100000) return "big";
  else if (k === 3) return "three";
  return "other " + k;
}
const r: string[] = [];
for (let i = -2; i < 9; i++) r.push(classify(i));
r.push(classify(100000), classify(-0), classify(2 ** 32 + 7), classify(3.9));
console.log(r.join(";"));

// a switch on a counter in a loop, the cases out of order, some sharing a body
let acc = 0;
for (let i = 0; i < 50; i++) {
  switch (i % 9) {
    case 8: acc += 800; break;
    case 0: case 4: acc += 4; break;
    case 2: acc -= 2; break;
    case 6: acc *= 2; break;
    case 1: acc += 1;
    case 3: acc += 3; break;
    default: acc += 1000;
  }
}
console.log(acc);
