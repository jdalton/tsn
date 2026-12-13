// expect-error: error[TSN2003]: new on a class value: the value is the P instance, but P is required here (a generic class used as a value is only supported with default type arguments), not supported yet
// At runtime a class has only one class record; tsn's generic classes generate one per type argument, and the class value is fixed to the default-type-argument one.
class P<O = string> {
  v: O[] = [];
}
const C = P;
const x = new C<number>();
x.v.push(1);
console.log(x.v.length);
