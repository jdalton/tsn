// Promise<{ y, x }> handed to () => Promise<A> with x written afterwards: the two shapes share one struct (no copy), Node prints 2 true.
interface A {
	x: number;
	f?: () => string;
}
function take(load: () => Promise<A>): void {
	load().then((a) => console.log(a.x, a.f === undefined));
}
const b = { y: "s", x: 1 };
take(() => Promise.resolve(b));
b.x = 2;
