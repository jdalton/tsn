class Hono<E extends string = 'x'> {
  name: E
  routes: string[] = []
  constructor(n: E) { this.name = n }
  get(p: string): this { this.routes.push(p); return this }
}
export { Hono as HonoBase }
