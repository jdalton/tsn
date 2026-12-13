import { z } from "zod";

function show(label: string, schema: z.ZodType, v: unknown): void {
  const r = schema.safeParse(v);
  if (r.success) console.log(label, "ok", JSON.stringify(r.data));
  else console.log(label, "err", JSON.stringify(r.error.issues));
}

// strings
const Str = z.string().trim().min(1).max(5);
show("str1", Str, "  ab  ");
show("str2", Str, "   ");
show("str3", Str, "abcdefgh");
show("str4", Str, 12);
show("str5", z.string().length(3), "ab");
show("str6", z.string().length(3), "abcd");
show("str7", z.string().regex(/^[a-z]+$/), "aB");
show("str8", z.string().regex(/^[a-z]+$/, "lowercase only"), "aB");
show("str9", z.string().startsWith("x-"), "y");
show("str10", z.string().includes("mid"), "nope");
show("str11", z.string().email(), "a@b.co");
show("str12", z.string().email(), "not-mail");
show("str13", z.uuid(), "123e4567-e89b-12d3-a456-426614174000");
show("str14", z.uuid(), "123");
show("str15", z.string().uuid(), "zzz");
show("str16", z.iso.datetime(), "2024-01-02T03:04:05Z");
show("str17", z.iso.datetime(), "2024-01-02 03:04");
show("str18", z.string().datetime({ offset: true }), "2024-01-02T03:04:05+02:00");
show("str19", z.url(), "https://example.com/x");
show("str20", z.url(), "not a url");
show("str21", z.string().toLowerCase(), "ABC");
show("str22", z.string().min(2, { message: "need two" }), "a");
show("str23", z.string("must be text"), 5);
show("str24", z.string().max(2), [1, 2, 3]);

// numbers
show("num1", z.number().int().positive(), 3);
show("num2", z.number().int().positive(), 0);
show("num3", z.number().int(), 1.5);
show("num4", z.number().min(1).max(10), 11);
show("num5", z.number().nonnegative(), -1);
show("num6", z.number(), NaN);
show("num7", z.number(), "1");
show("num8", z.int(), 2.5);
show("num9", z.int().min(5), 3);
show("num10", z.coerce.number().int().positive(), "42");
show("num11", z.coerce.number(), "abc");
show("num12", z.number().gt(1).lt(3), 3);
show("num13", z.number().multipleOf(5), 12);
show("num14", z.number().int().safe(), 2 ** 60);

// literals, enums, booleans, null
show("lit1", z.literal("a"), "a");
show("lit2", z.literal("a"), "b");
show("lit3", z.literal(["a", "b"]), "c");
show("lit4", z.literal(3), 4);
show("enum1", z.enum(["x", "y", "z"]), "y");
show("enum2", z.enum(["x", "y", "z"]), "w");
show("enum3", z.enum(["only"]), "w");
show("bool1", z.boolean(), "true");
show("null1", z.null(), undefined);
show("never1", z.never(), 1);
show("unknown1", z.unknown(), { any: 1 });

// arrays and tuples
show("arr1", z.array(z.number()).min(1).max(2), []);
show("arr2", z.array(z.number()).max(2), [1, 2, 3]);
show("arr3", z.array(z.string()), ["a", 1, "b", 2]);
show("arr4", z.array(z.string()), "x");
show("arr5", z.array(z.string()).nonempty(), []);
show("tup1", z.tuple([z.literal("agent"), z.string()]), ["agent", "x"]);
show("tup2", z.tuple([z.literal("agent"), z.string()]), ["agent"]);
show("tup3", z.tuple([z.literal("agent"), z.string()]), ["user", 1, 2]);
show("tup4", z.tuple([z.string(), z.number().optional()]), ["a"]);
