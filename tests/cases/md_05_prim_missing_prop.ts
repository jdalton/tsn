// Reading a property that is not on the prototype of a number / boolean held in a dynamic value gives undefined
// (micromark-util-combine-extensions: `list[index].add === 'after'` where attentionMarkers' items are character codes).
const items: unknown[] = [42, 95, true, { add: "after" }];
for (const it of items) {
  // @ts-expect-error Looks like an object (as in micromark).
  const add = it.add;
  console.log(add === "after", typeof add);
}
