class C {
  x = 1
  constructor(o: C.Opt) { this.x = o.y }
  get(): C.Status { return { ok: this.x > 1 } }
}
namespace C {
  export type Opt = { y: number }
  export interface Status { ok: boolean }
}
const o: C.Opt = { y: 2 }
console.log(new C(o).x, new C(o).get().ok)
