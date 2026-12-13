// A generic class hung on a class through namespace merging, written as `export import X = NS.X` (openai's client.ts:
// `OpenAI.CursorPage = Pagination.CursorPage;` with `export declare namespace OpenAI { export import CursorPage = Pagination.CursorPage; }`).
import * as Pagination from "./pagination.ts";

export class Client {
  name = "client";
}
Client.Page = Pagination.Page;
Client.CursorPage = Pagination.CursorPage;
export declare namespace Client {
  export import Page = Pagination.Page;
  export import CursorPage = Pagination.CursorPage;
}

const p = new Pagination.Page<number>([3, 4]);
console.log(p.first(), new Client().name);
const c = new Pagination.CursorPage<{ id: string }>([{ id: "a" }, { id: "b" }]);
console.log(c.nextCursor(), c.first()?.id);
