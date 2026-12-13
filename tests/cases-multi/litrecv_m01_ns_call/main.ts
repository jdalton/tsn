// A call through a module imported whole (`common.getValueByPath(...)`) in a program that also has object-literal methods using `this`
// (which turn on the literal-receiver call path, see codegen/litrecv.rs): the module namespace is not a value to evaluate (pi + @google/genai)
import * as common from './common.ts';

const counter = {
  n: 0,
  bump(): number {
    this.n++;
    return this.n;
  },
};

const data: unknown = JSON.parse('{"a":{"b":2}}');
console.log(common.getValueByPath(data, ['a', 'b']) !== undefined, counter.bump(), counter.bump());
