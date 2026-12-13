// A namespace with the same name as a class that only holds types (yaml's `export declare namespace Scalar { interface Parsed extends Scalar ... }`):
// produces nothing at runtime.
export class Scalar {
  value: string
  constructor(v: string) {
    this.value = v
  }
}
export declare namespace Scalar {
  interface Parsed extends Scalar {
    source: string
  }
  type PLAIN = "PLAIN"
}
namespace Shapes {
  export interface Pt {
    x: number
  }
  export namespace Inner {
    export type Id = string
  }
}
function src(s: Scalar.Parsed): string {
  return s.value + "/" + s.source
}
const kind: Scalar.PLAIN = "PLAIN"
const pt: Shapes.Pt = { x: 3 }
const id: Shapes.Inner.Id = "id"
console.log(src({ value: "a", source: "b" } as Scalar.Parsed), kind, pt.x, id)
