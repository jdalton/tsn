// highlight.js 10.7.3, route ③ (annotated original JS): the same calls pi's
// packages/coding-agent/src/utils/syntax-highlight.ts makes — import core, import
// the 21 eager grammars, register them, then highlight one snippet per language
// via hljs.highlight(code, { language, ignoreIllegals }).value.
import hljs from "highlight.js/lib/core.js";
import bash from "highlight.js/lib/languages/bash.js";
import c from "highlight.js/lib/languages/c.js";
import cpp from "highlight.js/lib/languages/cpp.js";
import csharp from "highlight.js/lib/languages/csharp.js";
import dart from "highlight.js/lib/languages/dart.js";
import go from "highlight.js/lib/languages/go.js";
import groovy from "highlight.js/lib/languages/groovy.js";
import java from "highlight.js/lib/languages/java.js";
import javascript from "highlight.js/lib/languages/javascript.js";
import json from "highlight.js/lib/languages/json.js";
import kotlin from "highlight.js/lib/languages/kotlin.js";
import lua from "highlight.js/lib/languages/lua.js";
import nix from "highlight.js/lib/languages/nix.js";
import perl from "highlight.js/lib/languages/perl.js";
import php from "highlight.js/lib/languages/php.js";
import python from "highlight.js/lib/languages/python.js";
import ruby from "highlight.js/lib/languages/ruby.js";
import rust from "highlight.js/lib/languages/rust.js";
import scala from "highlight.js/lib/languages/scala.js";
import swift from "highlight.js/lib/languages/swift.js";
import typescript from "highlight.js/lib/languages/typescript.js";

const eagerLanguages = {
  python,
  java,
  go,
  javascript,
  json,
  cpp,
  typescript,
  php,
  ruby,
  c,
  csharp,
  nix,
  bash,
  rust,
  scala,
  kotlin,
  swift,
  dart,
  groovy,
  perl,
  lua,
};

for (const [name, language] of Object.entries(eagerLanguages)) {
  hljs.registerLanguage(name, language);
}

const snippets: Record<string, string> = {
  bash: '#!/bin/bash\necho "hello"',
  c: "int main() { return 0; }",
  cpp: "#include <iostream>\nint main() { return 0; }",
  csharp: 'using System;\nclass A { static void Main() { Console.WriteLine("x"); } }',
  dart: 'void main() { print("hi"); }',
  go: 'package main\nfunc main() { println("hi") }',
  groovy: 'def x = "hi"\nprintln x',
  java: 'class A { public static void main(String[] a) { System.out.println("hi"); } }',
  javascript: 'const x = "hi";\nconsole.log(x);',
  json: '{"key": "value", "n": 1}',
  kotlin: 'fun main() { println("hi") }',
  lua: 'print("hi")',
  nix: "{ pkgs ? import <nixpkgs> {} }: pkgs.hello",
  perl: 'print "hi\\n";',
  php: '<?php echo "hi"; ?>',
  python: 'def f():\n    return "hi"\nprint(f())',
  ruby: 'puts "hi"',
  rust: 'fn main() { println!("hi"); }',
  scala: 'object A { def main(args: Array[String]) = println("hi") }',
  swift: 'print("hi")',
  typescript: 'const x: string = "hi";\nconsole.log(x);',
};

for (const [name, snippet] of Object.entries(snippets)) {
  const value = hljs.highlight(snippet, { language: name, ignoreIllegals: true }).value;
  console.log(name + "\t" + value);
}
console.log("languages", hljs.listLanguages().length);
