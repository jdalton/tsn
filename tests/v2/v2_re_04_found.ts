export {};
// tsn-regex-c16
// what tools/v2-refuzz.py found in the compiled matchers (src/regex_c.rs)
const s = "x1", t = "xĀAaébé11b1 bba aaab a0x1";
// a node after which nothing can fail still gives back its captures; an empty iteration's check follows the body
console.log(/(a|b?)?/.exec(""), /($|(x)??)?/.exec("x"), /(a??)?b/.exec("b"), /((?:a)?|c)?/.exec("cc"));
// a loop that must run a body which can fail without taking a character is followed by something that can fail
console.log(/\d??(|$){2}/.exec(s), /\d??(?:$){2}/.exec(s), /\d??($){2}/.exec(s), /\d??(a|(b)??$){2}/.exec(s));
console.log(/\d{0,1}?(?<n1>[^\DA]{1,3}-|(B{2,}?\b\W)??$|a1){2}/.exec(t), /(?:\W|0é.{1,3})??(?:1{0,1}\b){1,3}?(bé-)*/u.exec("é1"));
