// Two Error subclasses both declare `code` (one `string`, one `string | undefined`); a value narrowed to Error and cast
// to NodeJS.ErrnoException must read whichever class's own field (found with undici's ClientDestroyedError beside
// fetch's FetchCause, both read undefined: only lib-file classes with the exact field representation were consulted).
import { readFileSync } from 'fs';

class A extends Error {
  code: string;
  constructor() {
    super('a');
    this.code = 'A1';
  }
}
class B extends Error {
  code: string | undefined;
  constructor() {
    super('b');
    this.code = 'B1';
  }
}
function show(e: unknown): void {
  if (e instanceof Error) console.log(e.message, (e as NodeJS.ErrnoException).code);
}
show(new A());
show(new B());
show(new Error('none'));
try {
  readFileSync('/definitely/missing');
} catch (e) {
  show(e);
}
