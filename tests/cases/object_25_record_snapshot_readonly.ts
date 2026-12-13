// A fixed-size object passed to a read-only Record<string, any> parameter (@noble/curves' validateObject, @noble/hashes' aopts):
// when the callee only reads and does not keep it, it is copied into a dictionary; Object.getPrototypeOf(dictionary) is compared with Object.prototype
const aobject = (value: Record<string, any>, label: string) => {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new TypeError(`"${label}" expected object, got type=` + typeof value);
};
const aopts = (value: Record<string, any>, label: string) => {
  aobject(value, label);
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) throw new TypeError(`"${label}" expected plain object`);
  if (Object.hasOwn(value, '__proto__')) throw new TypeError(`"${label}.__proto__" is not allowed`);
};
function validateObject(object: Record<string, any>, fields: Record<string, string> = {}, optFields: Record<string, string> = {}, title = 'object'): void {
  aobject(object, title);
  function checkField(fieldName: string, expectedType: string, isOpt: boolean) {
    const label = title === 'object' ? `param "${fieldName}"` : `"${title}.${fieldName}"`;
    const val = object[fieldName];
    if (!Object.hasOwn(object, fieldName) && (isOpt ? val !== undefined : expectedType !== 'function'))
      throw new TypeError(`${label} is invalid: expected own property`);
    if (isOpt && val === undefined) return;
    const current = typeof val;
    if (current !== expectedType || val === null) throw new TypeError(`${label} is invalid: expected ${expectedType}, got ${current}`);
  }
  const iter = (f: typeof fields, isOpt: boolean) => Object.entries(f).forEach(([k, v]) => checkField(k, v, isOpt));
  iter(fields, false);
  iter(optFields, true);
}
type H2COpts = { DST: string; p: bigint; m: number; k: number; expand?: string };
const good: H2COpts = { DST: 'x', p: 7n, m: 1, k: 128, expand: 'xmd' };
validateObject(good, { p: 'bigint', m: 'number', k: 'number' }, { expand: 'string' });
console.log('ok 1');
const opt2: H2COpts = { DST: 'y', p: 5n, m: 2, k: 64 };
validateObject(opt2, { p: 'bigint' }, { expand: 'string' }, 'h2c');
console.log('ok 2');
try {
  validateObject(opt2, { DST: 'number' }, {}, 'h2c');
} catch (e) {
  console.log((e as Error).message);
}
const dict: Record<string, any> = Object.create(null);
aopts(dict, 'dict');
aopts(good as Record<string, any>, 'good');
console.log(Object.getPrototypeOf(dict) === null, Object.getPrototypeOf({ a: 1 } as Record<string, number>) === Object.prototype);
