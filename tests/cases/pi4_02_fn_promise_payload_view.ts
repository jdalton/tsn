// (was cases-reject/pi4_r02: now converted by the general Promise view, the value copied by the ordinary checked object conversion; Node prints 1 true)
// An inline arrow function returns Promise<{ y, x }>, passed to a parameter expecting () => Promise<A>.
interface A {
	x: number;
	f?: () => string;
}
function take(load: () => Promise<A>): void {
	load().then((a) => console.log(a.x, a.f === undefined));
}
const b = { y: "s", x: 1 };
b.y = "t";
take(() => Promise.resolve(b));
