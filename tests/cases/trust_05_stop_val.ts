// tsn-expect-stop: `maybe as P`: the value is undefined, which P cannot hold here
// A lying `as P` for a small object stored by value: Node keeps undefined; tsn stops explicitly (it used to dereference NULL: segfault)
interface P { x: number; y: number }
let maybe: P | undefined = Math.random() < 2 ? undefined : { x: 1, y: 1 };
console.log("before");
const forced = maybe as P;
console.log(forced === undefined);
