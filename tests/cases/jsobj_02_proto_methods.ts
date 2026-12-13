// J1b (docs/design-jsobj.md): calling a member by name on a dictionary object, own or inherited through its prototype chain,
// with this = the object; a non-function member is Node's TypeError.
const base: any = {
  kind: "base",
  greet: function (this: any, who: string) { return "hi " + who + " from " + this.name + " (" + this.kind + ")"; },
  count: function (this: any) { this.n = (this.n || 0) + 1; return this.n; },
};
const mid: any = Object.create(base);
mid.kind = "mid";
const o: any = Object.create(mid);
o.name = "o";
console.log(o.greet("you"));
console.log(o.count(), o.count(), mid.n, Object.hasOwn(o, "n"));
o.greet = function (this: any, who: string) { return "own " + who + " " + this.name; };
console.log(o.greet("me"));
delete o.greet;
console.log(o.greet("again"));
const objs: any[] = [o, Object.create(base), { name: "lit", kind: "lit", greet: base.greet }];
for (const x of objs) console.log(x.greet("loop"));
try { o.kind2(); } catch (e: any) { console.log(e instanceof TypeError, e.message); }
try { o.name(); } catch (e: any) { console.log(e instanceof TypeError, e.message); }
// an argument that itself calls a method by name must not disturb the outer call's this
const other: any = Object.create(base);
other.name = "other";
console.log(o.greet("n" + other.count()), other.n);
const holder: any = { run: function (this: any, x: any) { return this.tag + ":" + x; }, tag: "H" };
console.log(holder.run(o.greet("inner")));
