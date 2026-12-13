// TypeScript port of test262's harness/assert.js and harness/sta.js (also covers compareArray.js, which only re-exports
// what assert.js defines). Prepended to every sampled test262 test (one script file, as test262 runners do).
// The JavaScript originals use function constructors and expando properties on functions (assert.sameValue = ...),
// which TypeScript rejects in part; this port uses a class for Test262Error and keeps assert as a function with expando
// properties (which TypeScript accepts on function declarations). Same behaviour; failure messages can differ in corner
// cases noted inline. Types are deliberately loose (any): the originals are untyped.

class Test262Error {
  message: string;
  constructor(message?: any) {
    this.message = message || '';
  }
  toString(): string {
    return 'Test262Error: ' + this.message;
  }
  static thrower(message?: any): never {
    throw new Test262Error(message);
  }
}

function $DONOTEVALUATE(): never {
  throw 'Test262: This statement should not be evaluated.';
}

function isNegativeZero(value: any): boolean {
  return value === 0 && 1 / value === -Infinity;
}

function isPrimitive(value: any): boolean {
  return !value || (typeof value !== 'object' && typeof value !== 'function');
}

function formatIdentityFreeValue(value: any): string | undefined {
  switch (value === null ? 'null' : typeof value) {
    case 'string':
      return JSON.stringify(value); // original: typeof JSON !== 'undefined' ? JSON.stringify(value) : ... (JSON always exists)
    case 'bigint':
      return String(value) + 'n';
    case 'number':
      if (isNegativeZero(value)) return '-0';
    // falls through
    case 'boolean':
    case 'undefined':
    case 'null':
      return String(value);
  }
  return undefined;
}

function formatSimpleValue(value: any): string {
  const basic = formatIdentityFreeValue(value);
  if (basic) return basic;
  try {
    return String(value);
  } catch (err) {
    if (err.name === 'TypeError') {
      // original: Object.prototype.toString.call(value) (only reached when String(value) throws; affects messages only)
      return '[object Object]';
    }
    throw err;
  }
}

function assert(mustBeTrue: any, message?: any): void {
  if (mustBeTrue === true) {
    return;
  }
  if (message === undefined) {
    message = 'Expected true but got ' + assert._toString(mustBeTrue);
  }
  throw new Test262Error(message);
}

assert._isSameValue = function (a: any, b: any): boolean {
  if (a === b) {
    return a !== 0 || 1 / a === 1 / b;
  }
  return a !== a && b !== b;
};

assert.sameValue = function (actual: any, expected: any, message?: any): void {
  try {
    if (assert._isSameValue(actual, expected)) {
      return;
    }
  } catch (error) {
    throw new Test262Error(message + ' (_isSameValue operation threw) ' + error);
  }
  // the original reassigns the untyped parameter (message += ' '); a separate string variable gives the same text
  let msg: string = message === undefined ? '' : message + ' ';
  msg += 'Expected SameValue(«' + assert._toString(actual) + '», «' + assert._toString(expected) + '») to be true';
  throw new Test262Error(msg);
};

assert.notSameValue = function (actual: any, unexpected: any, message?: any): void {
  if (!assert._isSameValue(actual, unexpected)) {
    return;
  }
  // the original reassigns the untyped parameter (message += ' '); a separate string variable gives the same text
  let msg: string = message === undefined ? '' : message + ' ';
  msg += 'Expected SameValue(«' + assert._toString(actual) + '», «' + assert._toString(unexpected) + '») to be false';
  throw new Test262Error(msg);
};

assert.throws = function (expectedErrorConstructor: any, func: any, message?: any): void {
  let expectedName, actualName;
  if (typeof func !== 'function') {
    throw new Test262Error('assert.throws requires two arguments: the error constructor and a function to run');
  }
  // the original reassigns the untyped parameter (message += ' '); a separate string variable gives the same text
  let msg: string = message === undefined ? '' : message + ' ';
  try {
    func();
  } catch (thrown) {
    if (typeof thrown !== 'object' || thrown === null) {
      msg += 'Thrown value was not an object!';
      throw new Test262Error(msg);
    } else if (thrown.constructor !== expectedErrorConstructor) {
      expectedName = expectedErrorConstructor.name;
      actualName = thrown.constructor.name;
      if (expectedName === actualName) {
        msg += 'Expected a ' + expectedName + ' but got a different error constructor with the same name';
      } else {
        msg += 'Expected a ' + expectedName + ' but got a ' + actualName;
      }
      throw new Test262Error(msg);
    }
    return;
  }
  msg += 'Expected a ' + expectedErrorConstructor.name + ' to be thrown but no exception was thrown at all';
  throw new Test262Error(msg);
};

assert.compareArray = function (actual: any, expected: any, message?: any): void {
  // the original reassigns the untyped parameter; a separate variable holds the same value
  let msg: any = message === undefined ? '' : message;
  if (typeof msg === 'symbol') {
    msg = msg.toString();
  }
  if (isPrimitive(actual)) {
    assert(false, 'Actual argument [' + actual + "] shouldn't be primitive. " + String(msg));
  } else if (isPrimitive(expected)) {
    assert(false, 'Expected argument [' + expected + "] shouldn't be primitive. " + String(msg));
  }
  const result = compareArray(actual, expected);
  if (result) return;
  const format = compareArray.format;
  assert(false, 'Actual ' + format(actual) + ' and expected ' + format(expected) + ' should have the same contents. ' + String(msg));
};

assert._formatIdentityFreeValue = formatIdentityFreeValue;
assert._toString = formatSimpleValue;

// assert.js defines a global compareArray(a, b) with a .format property
function compareArray(a: any, b: any): boolean {
  if (b.length !== a.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (!assert._isSameValue(b[i], a[i])) {
      return false;
    }
  }
  return true;
}

function compareArrayFormat(arrayLike: any): string {
  // original: Array.prototype.map.call(arrayLike, String) (used in failure messages only; the loop differs only for holes)
  const parts: string[] = [];
  for (let i = 0; i < arrayLike.length; i++) parts.push(String(arrayLike[i]));
  return '[' + parts.join(', ') + ']';
}

compareArray.format = compareArrayFormat;
