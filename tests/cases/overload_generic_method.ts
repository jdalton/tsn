// An overload signature with type parameters while the implementation has none (yaml's Document.createNode<T>(value: T): NodeType<T>): the implementation is what is called
type NodeType<T> = T extends string ? { n: number } : { n: number; big?: boolean };
class Doc {
  contents: { n: number } | null;
  constructor(value?: unknown) {
    this.contents = value === undefined ? null : this.createNode(value, null);
  }
  createNode<T = unknown>(value: T): NodeType<T>
  createNode<T = unknown>(value: T, replacer: null | ((k: string) => void)): NodeType<T>
  createNode(value?: unknown, replacer?: unknown): { n: number } {
    return { n: String(value).length + (replacer === null ? 100 : 0) };
  }
}
const d = new Doc("abc");
console.log(d.contents?.n, new Doc().contents === null);
console.log(d.createNode(12345).n, d.createNode("xy", null).n);
