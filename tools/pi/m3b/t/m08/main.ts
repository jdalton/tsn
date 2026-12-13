// pi cli.ts gcc errors `sl<k>_id_delete_…` (openai's ~40 resource classes Xxx.delete(id, params?, options?) returning APIPromise):
// a call through an interface's method dispatches over every class with a same-named method. A class whose method only shares
// the name, with parameter / return pointers of other C types, was called raw in its slot (invalid C). Such an arm converts its
// arguments and result, or is not an implementation of the interface.
interface Store {
  del(id: string, opts?: { force: boolean }): Promise<boolean>;
}
class Mem implements Store {
  keys: string[] = ["a", "b"];
  async del(id: string, opts?: { force: boolean }): Promise<boolean> {
    const i = this.keys.indexOf(id);
    if (i < 0) return opts?.force ?? false;
    this.keys.splice(i, 1);
    return true;
  }
}
class Box {
  v: number;
  constructor(v: number) { this.v = v; }
}
class Other {
  del(id: string, opts?: { depth: number; tag: string }): Box {
    return new Box(id.length + (opts?.depth ?? 0));
  }
}
class Another {
  del(id: string, opts?: { force: boolean; why?: string }): Promise<number> {
    return Promise.resolve(opts?.force ? 2 : id.length);
  }
}
async function run(s: Store, id: string): Promise<void> {
  console.log(id, await s.del(id), await s.del(id, { force: true }));
}
async function main(): Promise<void> {
  await run(new Mem(), "a");
  await run(new Mem(), "z");
  console.log(new Other().del("xyz", { depth: 2, tag: "t" }).v);
  console.log(await new Another().del("pq"));
}
main();
