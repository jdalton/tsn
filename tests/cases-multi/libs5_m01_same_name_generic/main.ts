// Same-named generic classes in two modules: base.ts's Hono is exported as HonoBase, and the Hono here extends it (hono's hono-base.ts / hono.ts).
import { HonoBase } from './base.ts'
export class Hono<E extends string = 'x'> extends HonoBase<E> {
  constructor(n: E) { super(n) }
}
const h = new Hono('x' as const)
h.get('/a').get('/b')
console.log(h.name, h.routes.join(','))
