// Edge case: programs written without async functions, using only Promise and timers; the second argument of then; changing types along the chain.
function later19(v: number, ms: number): Promise<number> {
  return new Promise<number>((resolve) => {
    setTimeout(() => resolve(v), ms);
  });
}

function check19(v: number): Promise<number> {
  if (v % 2 === 0) return Promise.resolve(v);
  return Promise.reject(new Error("odd " + v));
}

const trail19: string[] = [];

later19(1, 2)
  .then((v) => {
    trail19.push("a" + v);
    return later19(v + 1, 1);
  })
  .then((v) => check19(v))
  .then(
    (v) => {
      trail19.push("even" + v);
      return "text " + v;
    },
    (e: unknown) => {
      trail19.push("unexpected");
      return "failed";
    },
  )
  .then((s) => s.length)
  .then((n) => check19(n + 0))
  .then(
    (v) => "still even " + v,
    (e: unknown) => (e instanceof Error ? e.message : "?"),
  )
  .finally(() => {
    trail19.push("finally");
  })
  .then((s) => {
    trail19.push(s);
    console.log(trail19.join(" > "));
  });

Promise.all([later19(5, 40), later19(6, 1)])
  .then((vs) => vs[0] * vs[1])
  .then((v) => console.log("product", v));
console.log("sync end");
