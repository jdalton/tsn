// A generic method inside a generic class (the method's own type parameter): generated per call (previously it reported "this type is not supported yet: U")
class Box<T> {
  v: T;
  constructor(v: T) {
    this.v = v;
  }
  convert<U extends string>(x: U): U {
    return x;
  }
}
const b = new Box(1);
console.log(b.convert("a"));
