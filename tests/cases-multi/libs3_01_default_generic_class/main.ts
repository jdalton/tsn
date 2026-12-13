import Box from './box.ts'
class Holder { b: Box<number> = new Box(); }
const h = new Holder()
h.b.add(1).add(2)
console.log(h.b.size)
