// concat'ing a dynamic value holding a fixed-element-type array (a dynamic value with a shape): appending each of its elements (marked's walkTokens: values.concat(callback(token)))
type MP = void | Promise<void>;
function walk(n: number, callback: (n: number) => MP | MP[]): MP[] {
  let values: MP[] = [];
  for (let i = 0; i < n; i++) values = values.concat(callback(i));
  return values;
}
const many = (n: number): MP[] => { const vs: MP[] = []; for (let i = 0; i <= n; i++) vs.push(undefined); return vs; };
console.log(walk(3, many).length, walk(3, () => undefined).length);
