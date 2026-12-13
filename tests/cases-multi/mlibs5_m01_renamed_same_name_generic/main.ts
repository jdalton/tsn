// Rename-and-re-export (master's marked path) + same-named generic classes in two modules (libs5's hono path) appearing at the same time:
// a.ts's Box is exported as Crate, and b.ts has a different Box; Crate must be recognized as a.ts's one.
import { Crate } from './a.ts'
import { Box } from './b.ts'
class Labeled<T> extends Crate<T> {
  show(): string { return 'L(' + super.show() + ')' }
}
const c = new Crate<number>(1)
const l = new Labeled<string>('s')
const b = new Box<number>().add(2).add(3)
console.log(c.show(), l.show(), b.show(), l instanceof Crate, c instanceof Labeled, b instanceof Box, (c as unknown) instanceof Box, (b as unknown) instanceof Crate)
