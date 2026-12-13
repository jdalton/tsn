import { z } from "zod";

// A recursive object written with a getter in the shape (zod 4's `get parent() { return Cat.optional(); }`): the shape is a
// dictionary of schemas in this runtime, so a getter entry is not supported yet. tsn must refuse it at compile time.
const Cat = z.object({ name: z.string(), get parent() { return Cat.optional(); } });
console.log(JSON.stringify(Cat.safeParse({ name: "a", parent: { name: "b" } })));
