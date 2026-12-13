function show(m: RegExpExecArray | null): string {
  if (m === null) return "null";
  let r = m.index + ":";
  for (let i = 0; i < m.length; i++) r += "|" + (m[i] ?? "U");
  return r;
}
const inputs: string[] = ["", "a", "ab", "abc", "aaa", "abab", "AbC", "a1b2", "a b", "a\nb", "__a--", "bca", "aab", "abba", "1ab1", "a.b", "AAAb", "cba", "x", "ab\nab", "\n-c", "\n_.\nb", "a_B-AA_--", " .cA.c-", "a.bc\na", "aB_\n", "   \n_c1bac_", "B. ", ".B - \n1-\n \nA", ".aB\n.", "ſ\ud83d.", "\ud83db.É", "Ké éé\n", "Bab-A\u2028", "aſcK-\nÉ .😀", "B- ſ\n", "éſ.\ud83d日aé\u2028\u20281", "1\ud83d ", "éü", ".😀.b1", "😀c.\nAé", "ſ\ud83dB.\nc-\u2028."];
function t0(): void {
  const re = /$B?A*-{2}|B/uy;
  let out = "0";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t1(): void {
  const re = /[^b]{2,}?/gms;
  let out = "1";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t2(): void {
  const re = /a{2,}?é*\d[^BA\n]/u;
  let out = "2";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t3(): void {
  const re = /(?<n1>1(A[a\S])(((?=a bb)|-b|\S{2}?\b){2}(?:\2)\Bc)(c-?))+a[c ]^/im;
  let out = "3";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t4(): void {
  const re = /Ba+?/;
  let out = "4";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t5(): void {
  const re = /b/;
  let out = "5";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t6(): void {
  const re = /[B_\-]1?(1{1,3}(((B1{0,2}){2}(?:-)))\d{1,3})^/my;
  let out = "6";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t7(): void {
  const re = / {2}/isu;
  let out = "7";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t8(): void {
  const re = /(?<= {2}_{0,2}a{0,2}|\W+?^)b/is;
  let out = "8";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t9(): void {
  const re = /\s1+?/iu;
  let out = "9";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t10(): void {
  const re = /(?<!.{2}?_|a(?:[\D1][\D]\d-|(😀a))cA)/imy;
  let out = "10";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t11(): void {
  const re = /(b|(?<n2>\d??)){0,2}? b/u;
  let out = "11";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t12(): void {
  const re = / [^B\n\d]*B|(?=\S??bB(^a))/;
  let out = "12";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t13(): void {
  const re = /^|a{0,2}([^b \W]1.{0,2}){1,3}a/msu;
  let out = "13";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t14(): void {
  const re = /  (?:\W?a?a?a??){2}?b{2,}/gim;
  let out = "14";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t15(): void {
  const re = /1?a^|_/g;
  let out = "15";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t16(): void {
  const re = /(_😀(?:\1){2,}(?:\1))/s;
  let out = "16";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t17(): void {
  const re = /[cc\w]\w1a{1,3}|\w{2,}|[ 1_]|1{1,3}?b/gi;
  let out = "17";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t18(): void {
  const re = /b/mu;
  let out = "18";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t19(): void {
  const re = /_{0,2}?[ü]+|\B(?:[^c][^A1\-]1(?:\B\b[_B\s]+(?!(?<n1>\ud83d1))))/sy;
  let out = "19";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t20(): void {
  const re = /b((?:_c{1,3})[\D_b]^){0,2}1/;
  let out = "20";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t21(): void {
  const re = /1|\b/su;
  let out = "21";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t22(): void {
  const re = /\s|cü\d|\sb/;
  let out = "22";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t23(): void {
  const re = /B{2,}/iy;
  let out = "23";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t24(): void {
  const re = /a|(?<!-\b-)A{0,2}/iy;
  let out = "24";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t25(): void {
  const re = /-|(?:\s{0,2} a?|[ a-z\-]\b[\-])a/y;
  let out = "25";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t26(): void {
  const re = /^b/u;
  let out = "26";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t27(): void {
  const re = /(\b\B(?<=[日1a-c]|a{1,3}😀+-[^A-B1B]{2}|(?:\1)(?:(ba?c)+(?<!ba\ud83d{1,3}B|b-b))-))??/y;
  let out = "27";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t28(): void {
  const re = / \b((?<=b(?:\1))é|\b(((bc|ba{2,}|日*?_b*B|-béB{1,3})(?:\3)(?:a a{1,3}?)-)\B[_]?A){1,3}\s$)/gs;
  let out = "28";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t29(): void {
  const re = /[\wA\D][_]{1,3}/giy;
  let out = "29";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t30(): void {
  const re = /a??/g;
  let out = "30";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t31(): void {
  const re = /(?!(?:(?:a{0,2}a[^\-Ab]{2})+?|1+|(?<n1>^\S(?:1{2}?_a?_))+?(?:a{2,} (_{0,2}b+a*|Aa{0,2}|_A{2,}\ud83d ))(?:😀{1,3}(?:\1){0,2})){2}(?<=\B(?:(?<=😀{2}|AB{2}a{0,2}?)B){1,3}_1*|\w))BB+/m;
  let out = "31";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t32(): void {
  const re = /a{0,2} b {0,2}?/;
  let out = "32";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t33(): void {
  const re = /1+/m;
  let out = "33";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t34(): void {
  const re = /\d(?<!(?:(?<!b(?:b{0,2} ü{2,})(aB*|a{2,})(?<n2>_{0,2}A{2,}|_{1,3}1A|b-){1,3})(?=\k<n2>{0,2}|^_| *?(c_B){2,}?b+|(?:c-*?))[^0-9 \n](?<!a+?(?<=b*a??b{1,3} {2}?)))*\B|_*(?:\3)(?:A(?:\2){2,}|_))/sy;
  let out = "34";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t35(): void {
  const re = /(?=(_{0,2}.(A{0,2}a*\W{2,}(?: B)?){0,2}((😀*É{1,3} ?B|a+)*))+(?<=(?:\3)c)cb)Ac/;
  let out = "35";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t36(): void {
  const re = /(?: +😀?){2}1+a/mu;
  let out = "36";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t37(): void {
  const re = /1(?<n1>c{0,2}?1)?/gs;
  let out = "37";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t38(): void {
  const re = /\s(?<=b*c+)/is;
  let out = "38";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t39(): void {
  const re = /c??(?:b[\-1ſ]|\B((?:\wa\b[\-]{1,3}?)))B/ms;
  let out = "39";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t40(): void {
  const re = /((\S(?<!1|\s(?:\1)1)(?:\1))A{0,2}_{2,}\d?){2,}$[B\u00c0-\u00ff]/ms;
  let out = "40";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t41(): void {
  const re = /[^Bb]_((?!\B (?<!(?:Ba)?\S{1,3}(?:\1){0,2}|a*B*(bb{0,2}?A*-{0,2}?)1)))(?:A(?=(?<=^(?:\2)|(?:\1))[A\u0100-\uffff_]{2}(?:(?:b)\b {0,2}))(?:\W*?^1a|(?<!(B?)+a??[\s]+)(?=(-*?)\S(?:\3)|Ab)B?(?<=(?<=a-a)_\S*(aab)))+b|(?:\2){1,3}(?:\5)c(?:\1)){1,3}/g;
  let out = "41";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t42(): void {
  const re = /(c| )_^/;
  let out = "42";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t43(): void {
  const re = /\Bb/;
  let out = "43";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t44(): void {
  const re = /aa/is;
  let out = "44";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t45(): void {
  const re = /(?:[c]*?bB+(?:a{2}?(?<=1(_1{2,})[ ]?)-))+?(?:(?:\1)?(?:\1)[\D\u00c0-\u00ff\-]{2,}?|(?:\1)(a??[\s\u0100-\uffffB]\w{2,}|(?:\2)){0,2}?(?<n3>(\s(?!b{0,2}ab)|b{2}?\da*(_|éa{2,}_{2})+)b(?!__(?:_){2,}|(b |cbc{2,}){0,2}?(?:\5)A?))*?b){0,2}[A\dc]{1,3}/;
  let out = "45";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t46(): void {
  const re = /(?<=b$) *|[a-c]b{0,2}/;
  let out = "46";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t47(): void {
  const re = /ab{0,2}-|a/msy;
  let out = "47";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t48(): void {
  const re = /^/gs;
  let out = "48";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t49(): void {
  const re = /[日]a\W(?<=(?<!-)1a\S)/i;
  let out = "49";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t50(): void {
  const re = /\bc+(?:(?=[ b_]+?1+)c{2,}?a)|(?:(?:-{1,3}-|a)[^_]b{1,3}(?<=[ba-z]))+?/is;
  let out = "50";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t51(): void {
  const re = /b+(?<n1>b*([\D\-]?)){1,3}/;
  let out = "51";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t52(): void {
  const re = /(?=(?!\b))[\D]{1,3}/;
  let out = "52";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t53(): void {
  const re = /A?(?:\b(?:([^A-Z]){0,2}(?:b| ^|(?:\1)[^AaA])\b(?=😀{0,2}.{2}c))[^1_])(?=(?:( {1,3}B{2,})[^\-A_]{0,2}(?!.(?:a|bb{2,}?_b))){2}(\bc?)b?)A/sy;
  let out = "53";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t54(): void {
  const re = /a/u;
  let out = "54";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t55(): void {
  const re = /(\Ba??)?(?:\1)??/m;
  let out = "55";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t56(): void {
  const re = /[0-1c]-{2}?(?:\b)./gm;
  let out = "56";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t57(): void {
  const re = /-[^b ][^_]|(?<n1>(?:(?:\1){1,3}(?<!a*_(?:\1)*?1|aA{0,2})b{0,2}|A{0,2}A1??^)){2,}\W(?:\1)/y;
  let out = "57";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t58(): void {
  const re = /\S(😀^(?:\1){2}b{2,}?)(\B(?<=(?:É1É+\b|(aa+ )[\n])?A)A)+/gy;
  let out = "58";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t59(): void {
  const re = /a(?<n1>\b){2}[\d]{1,3}?/msu;
  let out = "59";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t60(): void {
  const re = /B{2}?(?!(?<n1>(?:(?<!1É{2}b*)[\-c\n][\-A-B]{2,}😀{1,3})+\W) {0,2}c+?.+)/g;
  let out = "60";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t61(): void {
  const re = /a^/gy;
  let out = "61";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t62(): void {
  const re = /(?<n1>$1)/u;
  let out = "62";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t63(): void {
  const re = /É[\-\wa-b]c/i;
  let out = "63";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t64(): void {
  const re = /b/ms;
  let out = "64";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t65(): void {
  const re = /_{2}/g;
  let out = "65";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t66(): void {
  const re = /(?<= {2,}?|$B(?<=(?:A_+?(-?))(?:\B(?:\1)-{2,}.+?))-)\w1+/s;
  let out = "66";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t67(): void {
  const re = / {0,2}1\Sb|\ud83d*$/is;
  let out = "67";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t68(): void {
  const re = /(?:B1+_\d)?($(?: ??a(?=(?<= a1+|a{1,3}?-1?b{2}|éa1)a)|(?:\1)(?:(?:\1)))+(?:\1){2,}?|(?!(?<!(?:\1)(_))[aAb](?!\Wb))-){0,2}?(?:\1)((1?a|(?<=(?:\1)*?(?<!1b1a{2}?|b{1,3}?1 )b{0,2}?[^A-Z]|\d[B]{1,3}(?:\3)+[a\D]{1,3}|(?!bÉ+日*)1\S)){2}|(?:\1)*?)+/;
  let out = "68";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t69(): void {
  const re = /_(?<n1>\s??(?<=[^c_]\u{1F600})[B]{0,2})\u00e9{2}\S{0,2}/iuy;
  let out = "69";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t70(): void {
  const re = /(?!(?<!a{1,3}?$|$_{2}[\S ]{1,3}((1?aB)c?))(?:b{1,3}|c^[_AA-Z]*|b{2}?\B)(?<n3>c{1,3}_*|[B\S]日-{2,}){2}?)\B/gsuy;
  let out = "70";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t71(): void {
  const re = /\w??(?<=\w{0,2}?a_\ud83d+)\bb|1+c{1,3}\d*?/g;
  let out = "71";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t72(): void {
  const re = /--{0,2} |a+|(?=[\-])\d*/;
  let out = "72";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t73(): void {
  const re = /1A1\b/g;
  let out = "73";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t74(): void {
  const re = /éc[^_\-A]/is;
  let out = "74";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t75(): void {
  const re = /(?:.^(?=\d{2,}[^1]B\w|.))|a\w{2}A/my;
  let out = "75";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t76(): void {
  const re = /a\b(\W{2}?)_{2,}?|(?<!a$(?:(?:  _|(?:\1)* +?(?<=_{2}\u00e9b-)(?: c_{1,3}\ud83d))+\dc(?:(?:\1)-+?\b(?:\1)){0,2})(?=(?<n2>(?!-*)[^A-B1]+|(?=a{1,3}?-+?ba{2})(?!1a)(?=c)(1b{0,2}Ab){2,})\s+?|a{0,2}b+$)|a*?1)/y;
  let out = "76";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t77(): void {
  const re = /((?:\1)\s\S{2}?|\b)B+a {2,}|\W/gmy;
  let out = "77";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t78(): void {
  const re = /\B /;
  let out = "78";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t79(): void {
  const re = /_/;
  let out = "79";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t80(): void {
  const re = /Bc+(?<!(b{1,3}?(?<=(?:A{2}a{0,2}1){1,3}\b\b\s{2})((bü*){0,2}b(caa*|c-b{1,3}){2}(?:\3)*)*_|[\-]+\s((?:üÉ_){2}a\ud83d??)a+)(?:\3)1\S{2})/gs;
  let out = "80";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t81(): void {
  const re = /(?:([a-z0-9\D]??)*(c+?)*|(?:\1) {1,3}\W)\B(?:\1)?\d/;
  let out = "81";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t82(): void {
  const re = /B{1,3}?-/i;
  let out = "82";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t83(): void {
  const re = /_A|(?:  -{2}B){0,2}/s;
  let out = "83";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t84(): void {
  const re = /c{0,2}\Sa*?/gs;
  let out = "84";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t85(): void {
  const re = /(?<n1>(?:(1(?<!a)^\B)(?!c) [^B]|É{1,3}?-(?<!(?:\1)(?<n3>c )^a)a){0,2}(?<n4>B{1,3}\k<n4>)(?<=(?:\3))){0,2}?  \k<n3>/u;
  let out = "85";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t86(): void {
  const re = /a+?((?!(?=^(?:b{1,3}_*é{1,3})(?:\1)))(?:\1){2}?a)([ ])|A |(?:\2)[\sa-b\u0100-\uffff]/m;
  let out = "86";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t87(): void {
  const re = /a/gmu;
  let out = "87";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t88(): void {
  const re = /É(?:\d-)\Wa/;
  let out = "88";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t89(): void {
  const re = /[^a-c][1b]c*/iy;
  let out = "89";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t90(): void {
  const re = /(c^ü?|BA(([0-9Aa]{2,}?[^a-z0-1_]1{2,})[\u00c0-\u00ff]{0,2}(?:(?<n4>- {2}?)+\s(bb{2,}|\u{1F600}+?1+-?|b {1,3}?|A){2,}?(?:\3))|1{1,3}^[1](?:\5)*|[b]{2}(?:(?:A??ab{1,3}b{2,}|a{1,3}A_)(?:-??b)b{2}(?<!b*?|abc|11b{0,2})))((?:\1)a*))\Sb|[日][^a-c]{1,3}(?:(^é$)(?:\w{2}?b(c|\k<n4>b{2}?)a{1,3}?|[\n]\k<n4>)[^\-1])/mu;
  let out = "90";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t91(): void {
  const re = /(?!É{0,2}?c|a{2})(?<!bc{2,}(\B))(?:A{2}|c?(?!c{0,2})a{0,2}?|[ aé]c{2}aB{0,2}){2,}([\n\SB]((?:\3)(?:[\W\-]{2,})\b(?:\2)) )/gmuy;
  let out = "91";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t92(): void {
  const re = /[AAb]|$A(?<!([1])[ba0-1])[A]/;
  let out = "92";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t93(): void {
  const re = /-{0,2}?\S+\B|(?<!((?= *?(?<n2>1A)a[^a-z\S\-])(?:\1){2,})([\d0-1\u0100-\uffff](?:a1|[A-B \-]{2}(?:a1? )*c{1,3}?)+_)1??(?!^\b_[ b1]))b|\ud83d{1,3}?(A\s?(?=(?!(?<n5>É{2,}ba)(?<n6>aa?)+)\k<n2>??)B|1[_]){1,3}a/ms;
  let out = "93";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t94(): void {
  const re = /(b(?<!(?:[^ſa ])|[\-][Ac\-](?:\1))_|(?:(?:\1){1,3}\ud83d{2})|\Wa+(?=日{2,}\Ba{0,2}?))+?c/;
  let out = "94";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t95(): void {
  const re = /a*(?<n1>B[^\dB]?b|\k<n1>b{1,3}?B)(?:\1){1,3}(?:(?:\1){0,2})/is;
  let out = "95";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t96(): void {
  const re = /B(?=(?!ü))(?=^ [A\w]1)_??/;
  let out = "96";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t97(): void {
  const re = /B/;
  let out = "97";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t98(): void {
  const re = /[^\d0-10-1]{2,}1*?/iy;
  let out = "98";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t99(): void {
  const re = /a{2,}?/imu;
  let out = "99";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t100(): void {
  const re = /1_(?<=[A-ZB]-*(?<n1>(?<=(?:\1){0,2}b{2,}[\n](-b{2,}b)+|\S)_+(éb(- |b1{2})+?(?<n5>c?aAÉ{2}))\B)+|(_{2}?)a)/;
  let out = "100";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t101(): void {
  const re = /(([bA-B](?!a{1,3}?|(?!B1|-a+b*)(?:\2)(?:\2)|\b1)){2}?((?:(?<=b*)É*-+)?A)+?$\s|\b {2,}É)+?(?<n4>[a-c _]+ )^\d/iy;
  let out = "101";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t102(): void {
  const re = /éA[A-B](?:b)/m;
  let out = "102";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t103(): void {
  const re = /([_\DA]a a)/sy;
  let out = "103";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t104(): void {
  const re = /A+(\S(?=\u00e9{2,}a??)[0-9]((?:\1)(?:\2){0,2}))a/m;
  let out = "104";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t105(): void {
  const re = / \W??[0-9]*/y;
  let out = "105";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t106(): void {
  const re = /[a-b ]{2,}?11/i;
  let out = "106";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t107(): void {
  const re = /-^[a-z1\s]_|a{1,3}a??[^baé]/u;
  let out = "107";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t108(): void {
  const re = /(?:-+(?<=_(?<n1>[^日\w1]\w{0,2}(ABc日))|b{2,})\k<n1>(?:[a-cBc]{1,3}\w))_a/sy;
  let out = "108";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t109(): void {
  const re = /ba1/i;
  let out = "109";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t110(): void {
  const re = /(?<n1>(?:\1){1,3}b(?:(?=b))|(?<!\d)(?:(?<n2>(\ud83d*cA{2}?_{0,2}){0,2}?\b|_){2}|(?:\2)b\b))/;
  let out = "110";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t111(): void {
  const re = /(b(😀+?))/mu;
  let out = "111";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t112(): void {
  const re = /B?a{1,3}-| *c((?:1| -(-{2,}?(?:\1)[^A-Zſ]\w|(?:A*1É{0,2}?)b{0,2}|c{0,2}[A-Ba](É)*(?<=-))){2}-+?){2,}(?:\1)|^日A(?:\2)*?/g;
  let out = "112";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t113(): void {
  const re = /(a1(?<=(?!(a)c(?:\2)b)|[b_]$|\u00e9?|(?:( a{2,}a| ?a*?)a{2} (?<n4>B\ud83da)?|BBA){2}(B+b)a(?=b(?:Ab1{2}?|c111){1,3}|[\n\S]|a{1,3}?(?! ?)b))([\S0-1\S]b|b\B){2}|A{2,}c|Ba(?![1\w]{2,}?(?<=(?<=a__)(?:\5)(?!c{1,3})-?)(?!(?: )(c_ B|B+?b{1,3}?|B{2,}a_)(?!Bb{1,3}?c{1,3}a{1,3}))\k<n4>)(?<n8>b[^\S]\k<n8>|B(?:(?: ){1,3}){1,3}-|\k<n8>[Ab\-].(?:A(?:\1){1,3}){2})??)| -\s/giy;
  let out = "113";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t114(): void {
  const re = /(?<=((?:\1)*((?:\1))(?:\1){2}?\S){1,3}[a-c ]|a{2,})((?!\W{1,3}|$\W{1,3}?)b[a0-1]{0,2}\S){2}?/isy;
  let out = "114";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t115(): void {
  const re = /\b/gy;
  let out = "115";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t116(): void {
  const re = /[c]\W/;
  let out = "116";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t117(): void {
  const re = /b(?:(?:(?<n1>\k<n1>?(?<=a{0,2}?)))[\n\W]-.{2,}?)B/gisu;
  let out = "117";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t118(): void {
  const re = /(?:A|c1[__1]1|B*| (c{2,}?((a)[0-11c]{2})))\B(?!a{2,}(?:\3)(c(?:\3)+(?!😀(?:\1))))/ms;
  let out = "118";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t119(): void {
  const re = /_((?:\1)ca{2,}?(?<!a+?A)){2}?[A-Z]/m;
  let out = "119";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
t0();
t1();
t2();
t3();
t4();
t5();
t6();
t7();
t8();
t9();
t10();
t11();
t12();
t13();
t14();
t15();
t16();
t17();
t18();
t19();
t20();
t21();
t22();
t23();
t24();
t25();
t26();
t27();
t28();
t29();
t30();
t31();
t32();
t33();
t34();
t35();
t36();
t37();
t38();
t39();
t40();
t41();
t42();
t43();
t44();
t45();
t46();
t47();
t48();
t49();
t50();
t51();
t52();
t53();
t54();
t55();
t56();
t57();
t58();
t59();
t60();
t61();
t62();
t63();
t64();
t65();
t66();
t67();
t68();
t69();
t70();
t71();
t72();
t73();
t74();
t75();
t76();
t77();
t78();
t79();
t80();
t81();
t82();
t83();
t84();
t85();
t86();
t87();
t88();
t89();
t90();
t91();
t92();
t93();
t94();
t95();
t96();
t97();
t98();
t99();
t100();
t101();
t102();
t103();
t104();
t105();
t106();
t107();
t108();
t109();
t110();
t111();
t112();
t113();
t114();
t115();
t116();
t117();
t118();
t119();
