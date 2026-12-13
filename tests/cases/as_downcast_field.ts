// (x as Subclass).field: x is statically a parent-class instance; after as to a subclass, read a field that only the subclass has (the class is checked at runtime, and it stops explicitly if not).
abstract class B { abstract show(): string; }
class S extends B { items: number[] = [1]; show() { return "s"; } }
class T extends B { show() { return "t"; } }
function get(i: number): B { return i ? new S() : new T(); }
const a: B = get(1);
console.log((a as S).items.length, (get(1) as S).items.length);
(a as S).items.push(2);
console.log((a as S).items.length);
