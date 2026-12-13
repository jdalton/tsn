// Reaching the end of a function body without return: give undefined if the return type can hold undefined (previously it was an abort)
interface A { type: "a"; raw: string }
function space(src: string): A | undefined {
  if (src.length > 1) {
    return { type: "a", raw: src };
  }
}
function num(src: string): number | undefined {
  if (src.length > 1) return 1;
}
console.log(space("y") === undefined, num("y"));
const arrow = (s: string): string | undefined => { if (s === "k") return "K"; };
const anyRet = (s: string): unknown => { if (s === "k") return 1; };
console.log(arrow("k"), arrow("z"), anyRet("z"), anyRet("k"));
