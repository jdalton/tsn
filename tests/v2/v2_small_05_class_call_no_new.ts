export {};
// Calling a class constructor without `new` throws a TypeError (V8) that try/catch must catch. The [[Call]] entry of a
// class raised the process-ending tsn2_throw_type, so the catch never ran; it raises the pending exception now.
class Point { x = 1; constructor() { this.x = 2; } }
try { (Point as any)(); } catch (e) { console.log("caught: " + (e as Error).constructor.name + ": " + (e as Error).message); }
console.log("after");

// the other ways to reach [[Call]] of a class
class Base { constructor(public a: number) {} }
class Derived extends Base { constructor() { super(7); } }
try { (Derived as any)(); } catch (e) { console.log("derived: " + (e as Error).message); }
try { (Point as any).call({ x: 0 }); } catch (e) { console.log("call: " + (e as Error).message); }
try { Reflect.apply(Point as any, {}, []); } catch (e) { console.log("apply: " + (e as Error).message); }

// an uncaught one still ends the process with the same stderr text and exit code as Node
try { (Point as any)(1, 2); console.log("no throw"); } catch (e) { console.log("caught again"); }
