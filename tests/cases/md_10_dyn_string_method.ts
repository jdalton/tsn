// A method shared by arrays and strings called on a value whose static type is a union (or any) that holds a string at runtime
// (micromark's sliceChunks: `chunks[startIndex].slice(startBufferIndex, endBufferIndex)`, a Chunk is `number | null | string`).
type Chunk = number | null | string;
const chunks: Chunk[] = ["hello world", 32, "tail", null];
// @ts-expect-error `slice` is only on the string chunks.
console.log(chunks[0].slice(2, 7), chunks[2].slice(1));
const xs: any[] = ["abcdef", [1, 2, 3, 4]];
for (const x of xs) console.log(JSON.stringify(x.slice(1, 3)), x.indexOf("c"), x.includes(3 as any), x.at(-1));
