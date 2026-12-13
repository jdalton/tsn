import destr from "./src/index";

// 各种输入（布尔、数字、JSON 对象 / 数组、普通字符串）各 10 万次
const inputs = ["true", "123", "-1.5e3", '{"a":1,"b":[1,2],"c":{"d":"e"}}', "[1,2,3,4,5]", "hello world", '"quoted"', "null"];
const t0 = Date.now();
let n = 0;
for (let i = 0; i < 100000; i++) {
  for (const s of inputs) {
    const v = destr(s) as any;
    if (typeof v === "number") n += v;
    else if (v && typeof v === "object") n += 1;
    else if (typeof v === "string") n += v.length;
  }
}
console.log(n);
console.error("destr", Date.now() - t0);
