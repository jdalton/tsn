// opt seal with cstatic: a class's static method the program assigns (in plain sight) is no fact and is not pinned, also
// with the built-ins sealed (the solve's record of such writes is kept under seal); @google/genai's APIError.generate
export {};
class BaseErr extends Error {
  constructor(message?: string) { super(message); this.name = this.constructor.name; Object.setPrototypeOf(this, new.target.prototype); }
}
class APIError extends BaseErr {
  status: number;
  constructor(status: number, message?: string) { super(APIError.makeMessage(status, message)); this.status = status; }
  static makeMessage(status: number, message?: string) { return `${status} ${message}`; }
  static generate(status: number, message?: string): APIError { if (!status) return new APIConnectionError(message); return new APIError(status, message); }
}
class APIConnectionError extends APIError { constructor(message?: string) { super(0, message ?? "Connection error."); } }
function generateCompat(status: number, message?: string): APIError {
  if (!status) return new APIConnectionError(message);
  if (status === 400) return new BadRequestError(status, message);
  return new APIError(status, message);
}
(APIError as any).generate = generateCompat;
class BadRequestError extends APIError {}
const all: unknown[] = [APIError, BadRequestError];
console.log(APIError.generate(400, "x").constructor.name, APIError.generate(0).message, (all[0] as typeof APIError).generate(500, "y").message, APIError.prototype.isPrototypeOf(new BadRequestError(1)));
try { throw APIError; } catch (e) { console.log((e as typeof APIError).generate(400).name); }
// undici's MessageEvent: a static method taken out of the class and deleted
class Ev { type: string; constructor(type: string) { this.type = type; } static createFast(type: string) { return new Ev(type + "!"); } static keep() { return "kept"; } }
const { createFast } = Ev;
delete (Ev as any).createFast;
console.log(createFast("m").type, "createFast" in Ev, Ev.keep());
try { throw Ev; } catch (e) { console.log(typeof (e as any).createFast, (e as typeof Ev).keep()); }
