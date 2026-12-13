// Testing generic classes: Stack<T> push/pop, and using it to evaluate several postfix (reverse Polish) expressions.
class Stack<T> {
  private items: T[] = [];
  push(value: T): void {
    this.items.push(value);
  }
  pop(): T | null {
    if (this.items.length === 0) return null;
    const value = this.items.pop();
    return value === undefined ? null : value;
  }
  peek(): T | null {
    return this.items.length === 0 ? null : this.items[this.items.length - 1];
  }
  size(): number {
    return this.items.length;
  }
}

function evalRpn(tokens: string[]): number {
  const stack = new Stack<number>();
  for (const token of tokens) {
    if (token === "+" || token === "-" || token === "*" || token === "/") {
      const right = stack.pop();
      const left = stack.pop();
      if (left === null || right === null) return -1;
      if (token === "+") stack.push(left + right);
      else if (token === "-") stack.push(left - right);
      else if (token === "*") stack.push(left * right);
      else stack.push(left / right);
    } else {
      stack.push(Number(token));
    }
  }
  const result = stack.pop();
  return result === null ? -1 : result;
}

// Repeatedly push and then pop everything, checking the LIFO order and the sum of the elements.
function drainSum(limit: number): number {
  const stack = new Stack<number>();
  for (let i = 1; i <= limit; i++) {
    stack.push(i * 3);
  }
  let sum = 0;
  let last = -1;
  while (stack.size() > 0) {
    const value = stack.pop();
    if (value === null) break;
    last = value;
    sum += value;
  }
  return sum * 1000 + last;
}

const expressions: string[][] = [
  ["3", "4", "+", "2", "*"],
  ["5", "1", "2", "+", "4", "*", "+", "3", "-"],
  ["10", "2", "-", "8", "3", "/", "+"],
  ["7", "7", "*", "2", "5", "*", "+"],
];
let sum = 0;
for (const expr of expressions) {
  const value = evalRpn(expr);
  sum += value;
  console.log("expr", expr.length, "value", value);
}

const names = new Stack<string>();
names.push("alpha");
names.push("beta");
names.push("gamma");
const order: string[] = [];
while (names.size() > 0) {
  const name = names.pop();
  if (name !== null) order.push(name);
}
console.log("evalSum", sum, "drain", drainSum(30));
console.log("popped", order.length, order[0], order[2], "top", names.peek() === null, "size", names.size());
