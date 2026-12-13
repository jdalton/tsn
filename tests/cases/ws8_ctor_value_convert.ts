// new on a class value whose descendants take differently represented constructor parameters (openai's pages:
// the base takes `body: unknown`, a page class `body: { data: T[] }`): the arguments are converted per class.
class AbstractPage {
  tag: string;
  constructor(tag: string, body: unknown) {
    this.tag = tag;
  }
  describe(): string { return this.tag; }
}
class ListPage extends AbstractPage {
  data: number[];
  constructor(tag: string, body: { data: number[] }) {
    super(tag, body);
    this.data = body.data;
  }
  describe(): string { return this.tag + ":" + this.data.join(","); }
}
function build<P extends AbstractPage>(Page: new (tag: string, body: unknown) => P, body: unknown): P {
  return new Page("p", body);
}
console.log(build(ListPage as unknown as new (tag: string, body: unknown) => ListPage, { data: [1, 2, 3] }).describe());
console.log(build(AbstractPage, null).describe());
