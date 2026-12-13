// Destructuring { a, ...rest } from a dynamic value (hono's HonoBase constructor); rest is a union distinguished only by "whether a certain key exists" (on the other member that key is never);
// then Object.assign(class instance, rest).
type Env = { Bindings?: object; Variables?: object }
type GetPath<E extends Env> = (request: string, options?: { env?: E['Bindings'] }) => string
type Opts<E extends Env> = { router?: string[] } & ({ strict?: true; getPath?: GetPath<E> } | { strict: false; getPath?: never })
const defaultGetPath = (r: string) => r + '!'
class App<E extends Env = Env> {
  router: string[] = []
  readonly getPath: GetPath<E>
  constructor(options: Opts<E> = {}) {
    const { strict, ...rest } = options
    Object.assign(this, rest)
    this.getPath = (strict ?? true) ? (options.getPath ?? defaultGetPath) : (r: string) => r
  }
}
const a = new App()
const b = new App({ router: ['x'], strict: false })
console.log(a.getPath('p'), b.getPath('q'), a.router.length, b.router.join(','))
const c = new App({ getPath: (r: string) => '<' + r + '>' })
console.log(c.getPath('z'), c.router.length)
