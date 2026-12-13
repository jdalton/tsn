// WS8: a class instance read through a dynamic value keeps its symbol-keyed fields (the runtime spells a symbol key as the
// member's C name, see rt/tsn_map.h), and a user method called `__m` is an ordinary property (only a lib class's `__` members are hidden).
const KIND = Symbol("kind");
class Task {
  [KIND] = "task";
  __m(): number { return 3; }
  get __g(): number { return 4; }
}
const u: any = new Task();
console.log(u[KIND], typeof u.__m, u.__g);
