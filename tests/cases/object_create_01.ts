// Object.create(C.prototype, ...) makes an instance without running the constructor (yaml's Document.clone, Schema.clone)
const NODE_TYPE = Symbol.for("yaml.node.type");
const DOC = Symbol.for("yaml.document");
class Schema {
  name: string;
  tags: string[];
  constructor(name: string) { this.name = name; this.tags = ["a", "b"]; }
  clone(): Schema {
    const copy: Schema = Object.create(Schema.prototype, Object.getOwnPropertyDescriptors(this));
    copy.tags = this.tags.slice();
    return copy;
  }
  describe() { return this.name + ":" + this.tags.join(","); }
}
class Doc {
  declare readonly [NODE_TYPE]: symbol;
  comment: string | null = null;
  errors: string[] = [];
  schema: Schema;
  range?: [number, number];
  constructor(s: Schema) {
    Object.defineProperty(this, NODE_TYPE, { value: DOC });
    this.schema = s;
  }
  clone(): Doc {
    const copy: Doc = Object.create(Doc.prototype, { [NODE_TYPE]: { value: DOC } });
    copy.comment = this.comment;
    copy.errors = this.errors.slice();
    copy.schema = this.schema.clone();
    if (this.range) copy.range = [this.range[0], this.range[1]];
    return copy;
  }
}
const s = new Schema("core");
const s2 = s.clone();
s2.tags.push("c");
console.log(s.describe(), s2.describe(), s2 instanceof Schema);
const d = new Doc(s);
d.comment = "hi";
const d2 = d.clone();
d2.errors.push("e");
console.log(d2.comment, d.errors.length, d2.errors.length, d2.range === undefined, d2[NODE_TYPE] === DOC, d2.schema.describe(), d2 instanceof Doc);
d.range = [1, 2];
console.log(JSON.stringify(d.clone().range));
