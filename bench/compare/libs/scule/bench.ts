import { splitByCase, pascalCase, camelCase, kebabCase, snakeCase, trainCase, titleCase } from "./src/index";

// 各种写法的名字互转，每种 4 万次
const names = ["fooBarBaz", "XMLHttpRequest", "snake_case_name", "kebab-case-name", "Mixed-Case_andMORE.stuff", "already", "a1B2c3", "TheQuickBrownFox"];
const t0 = Date.now();
let n = 0;
for (let i = 0; i < 40000; i++) {
  const s = names[i % names.length] + (i % 7);
  n += splitByCase(s).length;
  n += pascalCase(s).length + camelCase(s).length + kebabCase(s).length;
  n += snakeCase(s).length + trainCase(s).length + titleCase(s).length;
}
console.log(n);
console.error("scule", Date.now() - t0);
