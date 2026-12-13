function show(m: RegExpExecArray | null): string {
  if (m === null) return "null";
  let r = m.index + ":";
  for (let i = 0; i < m.length; i++) r += "|" + (m[i] ?? "U");
  return r;
}
const inputs: string[] = ["", "a", "ab", "abc", "aaa", "abab", "AbC", "a1b2", "a b", "a\nb", "__a--", "bca", "aab", "abba", "1ab1", "a.b", "AAAb", "cba", "x", "ab\nab", "\nb", "b___", " Ab_a  \na_", "A\nb1", "", "", "", "-a .A a-A_", "-A1A.A_", "a -.", "B1", "K.B_ a c.", ".c aB\ud83d", ".-a  -\nB\ud83dé", "  😀a1AK", "K-\n\nA b\u2028", "É", "日B", "\nBcc", "\u20281b A", "-\ud83da c", "KA -KſKB"];
function t0(): void {
  const re = /(?:$a_(?=A{2}\S.(?<=A?)|B(?:É1{2,}?)_^))c(AAb{2,}?(?<n2>a(?:B(?:-?)a\k<n2>)(?:\2)-{2}))|b{0,2}ab|É/gimsu;
  let out = "0";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t1(): void {
  const re = /(?!\w)c?(-*(?!a{0,2}?(?:(?<= +? *?cA)日(?:\1){0,2}_{0,2}){0,2}?)日??)??c{0,2}|(?:\1)/ms;
  let out = "1";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t2(): void {
  const re = /[a-z]c{1,3}((?!(?:\1)(?:\1)(?:\1)((É日cb{2}){1,3})|a(?:(?:\3)+?[^1日][A-ZA-B]{0,2})(?:\2){1,3}(?:(😀A){0,2}?(?:\2){0,2}?c{2}){2,}|(?:(?<=cA)(?<n5>b+b)[^a-bA_]{2,}(\ud83d?b))(?:\5){2}_)B_+?(?=(b+?[c\W]$\w)*?(?:AB\k<n5>{1,3}?[B]|bc{0,2}|[Ba-b\-]?\B\k<n5>{0,2}b){2,}?))/gs;
  let out = "2";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t3(): void {
  const re = /b b{2,}?(?<n1>\dA|^(?:\1)+^[a-c]){1,3}?|(?:\1)\w(?:\1)*/gms;
  let out = "3";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t4(): void {
  const re = /[B1a-b] {1,3}?b+?/g;
  let out = "4";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t5(): void {
  const re = /_??a((?:(?<= \s{1,3}^[B0-9]?))\B)\d/imy;
  let out = "5";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t6(): void {
  const re = /[a\w]/m;
  let out = "6";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t7(): void {
  const re = /\d|(?<=\b-)_/;
  let out = "7";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t8(): void {
  const re = /b/suy;
  let out = "8";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t9(): void {
  const re = /b{0,2}(?<n1>(?<n2>(?:(?=  {0,2}?--{2,}))){0,2}?\Bb){2}?B/i;
  let out = "9";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t10(): void {
  const re = /\s\w(?:^\W{0,2}Ac+?){1,3}?|\S{2}(?:(?!(?:( b+\u00e9?) (?:a1{2,}){2,}?|\Bbc(?:\1)))\s{0,2}((c{2,}?(?<= {2}?B{0,2}B))|\B *?(?:(?=-B)){1,3}?\b)|[aA-Z日]{0,2}b+((?:\1)|[1]_)+)/m;
  let out = "10";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t11(): void {
  const re = /\s{2,}-??/im;
  let out = "11";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t12(): void {
  const re = /B(?<n1>-日{0,2})*?/y;
  let out = "12";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t13(): void {
  const re = /(?:b+)?(\B((?<=c{1,3}?[B])bA[^0-1]+|[c0-9A]?c^\w)(?=(?:(?<n3>B*aa{2}){1,3}?a{1,3}\W|(Bc|-?|a{1,3})[b]|(?:\3)^){2}?[\D1a]{2}?c)\k<n3>){1,3}|1*/g;
  let out = "13";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t14(): void {
  const re = /1/;
  let out = "14";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t15(): void {
  const re = /(?<n1>(?:(?<=^bB_)(?:(?=-a-)(ab{2}?1{1,3}a))|$|_b|(?:\2).{1,3}(?:\2)))(?<!(?<n3>((_a? |a|aB +?){2,}\W??[\w\n\d]+[B日B]|[\-b]\b[^ſ\-]{0,2})[\-]é)(?<n6>1{1,3}?|-a)a.+?)(?=(?!(?!1a*?|a{0,2}?)|(?:B{2}[\-\s]|(?:\3)?[ A-Z]$c|c.\B){0,2}).{0,2}(\w{2,}(?<=(?<n8>A{2,}?1a{0,2}a)-(?:\7){2})\w)|cb{0,2}|(?<n9>B*?(?:\1){2}ü{1,3})(?:\s??)*\k<n6>?(?:\1))|[1ſ0-1][ſ\n\s]+?(?<n10>A) /gi;
  let out = "15";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t16(): void {
  const re = /[0-9日c]?_^/mu;
  let out = "16";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t17(): void {
  const re = /A_/giy;
  let out = "17";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t18(): void {
  const re = /(B_{2}b)A|\w{2,}(?<=(?=(?:(?:\1)))[_\-_])(?:\w(?:\1)(?!(?<n2>[1A-B])\b(?<=c\b)(?<=\B-+?a))a)((?:\3)(?:[0-1\S]??|c(?:(?:B{1,3}c)+?$){1,3}(a\s))+1{2}){0,2}?/g;
  let out = "18";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t19(): void {
  const re = /(?=A([^_1\W] )-[A0-9])/y;
  let out = "19";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t20(): void {
  const re = /1a(?:-\B( (?:A??[^b](?:\1)(日a_|bB){0,2})+b?b).){1,3}(?<n3>(?:(?:-{1,3}A{0,2}\k<n3>)+?)*c|A(a*(?:\4)))/u;
  let out = "20";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t21(): void {
  const re = /(?:(?=a-\S{2,})b+)_|(?=(A\S{1,3}((?=cbbc)B(b -{2})[^b])|A)((?:\3)+a)?\B)((?=[\-]{2,}a[ſ\W])(-))/;
  let out = "21";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t22(): void {
  const re = /\ud83d(?:😀*?(?!A)a(?!\ud83d)|ü \b|$a(?!😀{1,3}.*?)[a-b\d])+?B??/gi;
  let out = "22";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t23(): void {
  const re = /(?=(?=-{2}\B)[^\Wb]{0,2}Ab{2,}|\w?\bB)a??1{0,2}?_/iu;
  let out = "23";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t24(): void {
  const re = /^b\ba+/;
  let out = "24";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t25(): void {
  const re = /_(?<n1>B\k<n1>{0,2}[^1a-b](?!(?:\1){0,2}[^10-9]?[\Dc]|😀(B)(?:\2)-)){2}1{2}?\b/iy;
  let out = "25";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t26(): void {
  const re = /[\s日c][^a-c]/iuy;
  let out = "26";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t27(): void {
  const re = /(?:b {1,3}?b(?<!1((A){0,2}(B*)*?(?:\3)(?:c{2,}?BA{1,3}?){2})??[\s0-9a]+(?:\2))|(?=(?:\2)b*^1)){1,3}|(?!(?<!B*(?<=.*))(.{0,2}?([_\s1]?|(?:\1)(?<=A-)|[\-ü]\w|-{2,}?1a(?:\5)){2,}(1{2,}?(?:\4))?)[^1A-Zſ])-a_{2}/;
  let out = "27";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t28(): void {
  const re = /(?<=b[B\-\D])/u;
  let out = "28";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t29(): void {
  const re = /(?:1(?:[^\S]|\SBb{1,3})(?<n1>[0-9a\S]^B(?:\1){2,})(?:c{2,}[a]{1,3}?a)??|B[ü\d0-1]{0,2}|((?<=\w+(A{1,3}B|B{1,3}?b){0,2})(?:\2)?(?<=(üb\u00e9{2}){2}(?:\2){2,}\k<n1>?(?<n5>b{2,}a{0,2}cc|-a)+?|b{2,}?[A-Bb]c(?:\5)*))){0,2}(?:\1){2}[A-Bé]{2}?(_$(((a)1)|(?:\1)(?:\7)((?:\1)a??(?!cb__+?)(Aaa{1,3}){2})$){0,2})/i;
  let out = "29";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t30(): void {
  const re = / |(?:é{1,3}\u{1F600}b+)(?:_a\b|c??$)+/isu;
  let out = "30";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t31(): void {
  const re = /ü??| ?/s;
  let out = "31";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t32(): void {
  const re = /__(?:A+(?<=(?:1*?(?!_{0,2}?c|Ab?))((?:\1)\S)))+?/u;
  let out = "32";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t33(): void {
  const re = /-/gu;
  let out = "33";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t34(): void {
  const re = /c{0,2}[A-B]-[A\-]|(?:$[B\na]{2}?)/m;
  let out = "34";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t35(): void {
  const re = /(😀+_)+/y;
  let out = "35";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t36(): void {
  const re = /B(?<!b\w{1,3}) c{0,2}/i;
  let out = "36";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t37(): void {
  const re = /( {0,2}[\D ] (?=(?:\1){0,2})){1,3}b{2,}?(?<!É(?:ab?){0,2}?(?:\1)(?=[B\d]|-(?=(?:\1)(?<!b ))(?<!a*|(?<!😀 a{2}?))))A{2,}/u;
  let out = "37";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t38(): void {
  const re = /^\s{2}\B/gu;
  let out = "38";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t39(): void {
  const re = /(?!b{1,3}[^\u0100-\uffff\n ]{2}?)(?<n1>B*A{1,3})/msu;
  let out = "39";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t40(): void {
  const re = /B|^1{0,2}|[ \w]*?(?:c\u00e9{1,3}?)|A(?<=A|B+|\ud83d[bAB]+?b_)_*/m;
  let out = "40";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t41(): void {
  const re = /a{2}?1|_{0,2}(B(?=(?<=(?! 1+))\bb? {2})1|[1\w\-]{1,3}((?:\2)*b(?<! {1,3}(?!a )(?:b|c_{1,3}b ))))(?:c^){2,}?\W/iy;
  let out = "41";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t42(): void {
  const re = /\d+b(?:((?:\1)[\nc](?:\1))?\s_+|( \u00e9 |\db??((?:\1)+_)))/im;
  let out = "42";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t43(): void {
  const re = /(?!(b))/;
  let out = "43";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t44(): void {
  const re = /(?<n1>b((?<n3>(?: a_+_)^(c{2,}a*)*?-{2}|_$\sc)(?:\1)))*^(?<!-)c/g;
  let out = "44";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t45(): void {
  const re = /\s{2}\B/;
  let out = "45";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t46(): void {
  const re = /aA{1,3}b{2}/u;
  let out = "46";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t47(): void {
  const re = /(?:É*?)*?1-/su;
  let out = "47";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t48(): void {
  const re = /A? {2,}[\-a-c]?/isu;
  let out = "48";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t49(): void {
  const re = /(?<=^(?:(?![^1]?)A|1{0,2}(?<=é{1,3}?éA{2}b+)[a-bB]\b))/imu;
  let out = "49";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t50(): void {
  const re = /(?<![B\-\-])[A-ZA-B]/u;
  let out = "50";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t51(): void {
  const re = /a{2,}?(b+b*[\u00c0-\u00ff0-1ü])(?:\1)\b|(?:b(\W){1,3}(?<=(a{2}(?:1a)\b)+(?:c)\s)\S)*\B(?:\2){2,}./giy;
  let out = "51";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t52(): void {
  const re = /[c1\-]\sb+$|[A-ZA\-]{1,3}/gmy;
  let out = "52";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t53(): void {
  const re = /(?<n1>_){1,3}/gs;
  let out = "53";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t54(): void {
  const re = /(?<!-*)_/gy;
  let out = "54";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t55(): void {
  const re = /(?:\BB)(?<!.\wa)\d/;
  let out = "55";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t56(): void {
  const re = /a?/;
  let out = "56";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t57(): void {
  const re = /^./i;
  let out = "57";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t58(): void {
  const re = /aa {1,3}?^|(?! +)|\S[ a]| {0,2}((?!\W*?\B😀{1,3}\d|[0-9a-cc](?:(?:\1)*?[B]?))1{0,2}\b([1 ]*b+?(?:\2)?[A])) {2}/y;
  let out = "58";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t59(): void {
  const re = /ü{1,3}/;
  let out = "59";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t60(): void {
  const re = /\Ba{2}|[\DB\W]{2,}/msu;
  let out = "60";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t61(): void {
  const re = /(?<n1>c\w(?:\1)+?(?=_{0,2}(?:\1)*| {0,2}?([\d]+?[\d](?:\2)+|É(BAb)+b)((?:a_b{2,}?c){0,2}?\B$|[\-10-1](?:\3){0,2}b|(?:\2){0,2}(?:\1)\bA+)?((é)\k<n1>1(?!1  _??|c1*b{2}?É))|\k<n1>[c](?:B)|(?:\B(b| {2})(b日{0,2}|b??-{2,}1)+?(?:1*)*)*?[cé](B{2}(b1)[\-cB](B{0,2}b-a{2,}?|_AA){2,}?)a*)){0,2}|((?:\12)b{1,3})$-1/m;
  let out = "61";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t62(): void {
  const re = /b?(b- {2,}?(?=_{0,2}(?:\1) )|b{0,2}(?:\1))(?=\s)(?:(?=[c]{1,3}?)é{0,2}(a1b*A{2}?)(?:^[\-\-]))+|(?:_{1,3}?\b(((B*a|aB{0,2}B{0,2} {0,2})(-ab)))|(?:\6)(b(?<n8>_{1,3}A)+)+?)/sy;
  let out = "62";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t63(): void {
  const re = /^$[c]{1,3}|B(?!B{1,3}?^\b)1/g;
  let out = "63";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t64(): void {
  const re = /(?<!$(?:Bb(?<!(?<=_ a{2}))^)?[\s]A|[ c]é(?<=((?:\1)(?=ba)b|[c]|a{1,3}?a{2}?\b-)b+|b {0,2}c{2,}b{2}?))/sy;
  let out = "64";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t65(): void {
  const re = /a*bB{1,3}(($){0,2}?)/iu;
  let out = "65";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t66(): void {
  const re = /[a0-1c]\BA{2}^|  11{0,2}/;
  let out = "66";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t67(): void {
  const re = /([^\w]){0,2} /;
  let out = "67";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t68(): void {
  const re = /(?:[^B][cb](.$((?:\2)a(?:\1){2}-|$a{2,}?)\B)*(?:b(\d{1,3}?){2}|[\u0100-\uffff]{1,3}a^)){2}?/uy;
  let out = "68";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t69(): void {
  const re = /a\W[ſ\-]B/g;
  let out = "69";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t70(): void {
  const re = /B\S/y;
  let out = "70";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t71(): void {
  const re = /(?<!c|(?!1((?= |Aa1?)[a-c]{1,3})|(?:\1){0,2})(?:\1))(?<=[^_]?É[bſ]{1,3}?|-|日a|c([\-aA-Z])((?:_(?:\1)(?<=AB)))\b)B/g;
  let out = "71";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t72(): void {
  const re = /\s{2,}(?<n1>(?!(\b|[A-Z](?<= {2}\u00e9+b{0,2}É)(?:aa1|b{0,2})+?[A]){2})((?!B*(?!ba1*B{0,2})a))*){0,2}(?<n4>[^üb\u0100-\uffff])b/g;
  let out = "72";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t73(): void {
  const re = /(?!(?<!(?:a*\WÉ)*?)((?:\1)((1?b{0,2}?)*?(_){2,}?A(?:\3)|[A-B]{0,2}.*|\S{0,2}){0,2}?))(?=b+b+?)日/m;
  let out = "73";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t74(): void {
  const re = /1{2,}\bb |B/s;
  let out = "74";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t75(): void {
  const re = /\d(?:a((?: +^\W){1,3}?a(?=(b+1)-A{2,}B?)a)a(-üB(?:\3)|(a)(?:\1)+a{2,}?$)??)(?<!^|\bc*(?<=(c😀日B{1,3}?){2,}?\B))(?:\2){0,2}/gi;
  let out = "75";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t76(): void {
  const re = /[^ ]??|_+(?:b{2}?É[b]+)__/im;
  let out = "76";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t77(): void {
  const re = /(?<!(?=((?=-))(\s{0,2}^c??)(?:_){1,3}?\d)--{1,3}?\u00e9)(?:\2){1,3}/my;
  let out = "77";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t78(): void {
  const re = /(?![\d]{2,}(?!$\w\S))/iu;
  let out = "78";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t79(): void {
  const re = /\s(?<n1>a{2,}| (?<=(?!$b)ab\k<n1>*?)(?<![a-cA-Ba]B{2})(?:\1)+?|(?:(?<=[ b][ a](?<!A{0,2}-B|a\u00e9{2,}?)|a{0,2}\k<n1>(_{2,}Aa{2,}|a??)-|\k<n1>{2,})c{0,2}^|(?=(?<!b{2,}?AAA|-{2,}b).)a1|(?<n3>\s |c1\b(?:Ac{0,2}A){0,2}|a(a-{1,3}?)(a{1,3}?-{2,}B){1,3}\w)ba|[^日_]?[^\u0100-\uffff1日])\b)/;
  let out = "79";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t80(): void {
  const re = /-a \B|(?:$|(B|[\da-c]\B-?|(?:\1){2}?-)?a😀(?:\1)|[ A](?:\bc+ü\ud83d)BA)|(?<!(bA)1(?<=(?:\1)a{2}(?:\2){2,}|(?:(?:\2){2,}|(?:é*){2,}?a{0,2})b[a-c]+?)(?:\2)|(?:\b(?<=(?:b?b))((?:\2)B?\b)A+)??[a-cc])^1*?/m;
  let out = "80";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t81(): void {
  const re = /1/i;
  let out = "81";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t82(): void {
  const re = /A$$/gisu;
  let out = "82";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t83(): void {
  const re = /a/my;
  let out = "83";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t84(): void {
  const re = /(?!b*?^((?:[\-]|[^A-Z]{2,}[Aa-b]{2,}\w){2,}((?:\1)(?:11-b)(?:\2){1,3})\W(c(?<n4> {2,}? {2}b {1,3}?)(?:\4)(?<n5>a{2}?1|a\u{1F600}{2}?)){2})[1 ]??)(?:bc(?<n6> +.){1,3}|1{0,2}^\S)/imu;
  let out = "84";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t85(): void {
  const re = / {1,3}?/imu;
  let out = "85";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t86(): void {
  const re = /(?<n1>aa*\k<n1>)/msy;
  let out = "86";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t87(): void {
  const re = /\s1(?:_+-)/u;
  let out = "87";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t88(): void {
  const re = /$A/;
  let out = "88";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t89(): void {
  const re = /c\B\w/gs;
  let out = "89";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t90(): void {
  const re = /a\u00e9/i;
  let out = "90";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t91(): void {
  const re = /A(?<n1>$){2,}B((_(?<=b*?b{2}?c1|1a(?:\2)a|(?:\1)b)\B)ü*(\b|é\bc+?B)(c(\k<n1>(?:\5))+\w{2}?-)*?|a[^_\na]+?){1,3}?|a{2}(?<!a[0-9](\k<n1>[^Ac ]|é+AB{2,}\b)|b(?:\u{1F600}[b]|[^\né0-1]a)*(?:^){2}?)|_a/mu;
  let out = "91";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t92(): void {
  const re = /(((?:(?:\2)(?=1B{2,}?)(?:\1)+\d+|Ac)+?|(?<n3>É(?:_{0,2}B-| +_*-c)(?<=ca{2,})(?<n4>-_){0,2})?)[\S\s]*(a[日a]){2,})*\k<n4>/s;
  let out = "92";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t93(): void {
  const re = /[ca-zA-Z]{2,}?a|AB{1,3}?[^1B]*$|_??/s;
  let out = "93";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t94(): void {
  const re = / _[b日]|-|(?:  )\d??_/;
  let out = "94";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t95(): void {
  const re = /_\wc|(?<!B[c\-a-c]{2}?1{2,}?)[1]?((?:éa{0,2}?){0,2}[\DB]{1,3})/gy;
  let out = "95";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t96(): void {
  const re = /(?: -{2,}?|-a{2,}BA)/;
  let out = "96";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t97(): void {
  const re = /[^\u00c0-\u00ff]\s{0,2}(?=\b)a|B(?:(a{0,2}?(?:\1))(?=(?=é(?<=a{2}\ud83d)|A{2,} [^ab0-9]))(a(?:(?:\2)A(?!c+?b+?)(?!日1*?cc{2,}))b)b)b{2,}/gims;
  let out = "97";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t98(): void {
  const re = /((\ud83d*)?a*\S*){0,2}/is;
  let out = "98";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t99(): void {
  const re = /(?<!((?:[^a][ \d\u00c0-\u00ff]\b(ac A))\B(-*[\-](c{1,3}?b+Ba|B+?aB|bBc??B){1,3}1*)(?:\2){2})+?\S\d )[1]/u;
  let out = "99";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t100(): void {
  const re = /\d+/m;
  let out = "100";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t101(): void {
  const re = /A(?:([^0-9c0-9]A{0,2}($[\d\-]*)?(?:(?:\1)|_a[c]|c)|c+Bb\B|(?<![0-1]{0,2}(?<=aa| a*a{0,2}?)^(?:\2)*)){0,2}[c](?:\2) )/isuy;
  let out = "101";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t102(): void {
  const re = /cüc/muy;
  let out = "102";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t103(): void {
  const re = /\W{2}\s|(?<=aa{1,3}^b).{1,3}/iu;
  let out = "103";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t104(): void {
  const re = /[^_]\B(?:_??(?<=(?![^aa-b]\s(1)\d?|(?: *)a??(?<=c)(?=b b))((?:\2){1,3}-|[^ba-b][é]|(?=cé)[\d1]+?|(?:\1)??AB?){2,}(?:(?:\2)^a{2}[Ba ])+|\W(?=B+$(?<n3>bc+\u00e9)|cé_?(?!é1{1,3}a?|b-{2}?)))(?:\3)?A)/iy;
  let out = "104";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t105(): void {
  const re = /(a(?:\B[^\W](?:\1)é{1,3}?)?)(?:b{2,}$(?:\1))?b(?=(?:\1){1,3}?)|-_{0,2}^(?: +?b)/gm;
  let out = "105";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t106(): void {
  const re = /c{1,3}?b|1(?:(?=(?:(?<n1>ba{0,2}? )*?(?:c*?)1){2} {2}?a(?:\1))(?<n2>(?<=b\b|(?<!a?B)b+?c)(?<n3>(?:1acb){2})?)*?(?:\1)+)/s;
  let out = "106";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t107(): void {
  const re = /(?<n1>1((?<=b??))){0,2}(?<=\w\k<n1>a*?)[^A\WA](?<!c* {1,3}?)/i;
  let out = "107";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t108(): void {
  const re = /b +Aa{1,3}/;
  let out = "108";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t109(): void {
  const re = /😀(?<=1{2}?A{1,3}-{2,})|(?<n1>c^)a.(?:(?=^$(?:[\-1](?: {2}A1|a)(b??a{0,2}){1,3}))éa(?!a1(b(?!\u00e9_))a{2,})|^)/i;
  let out = "109";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t110(): void {
  const re = /(?=é+)/g;
  let out = "110";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t111(): void {
  const re = /(?:(é{0,2}(?!\W-{1,3}|a{2,}?|c+^\B)_\B)b{0,2}(?:\1){2}([a-c][\u0100-\uffff]B){2,}|É{1,3})(?:\2)b{1,3}/m;
  let out = "111";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t112(): void {
  const re = /(?:ü[\S\dB]B)/s;
  let out = "112";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t113(): void {
  const re = /_(?:B{0,2}|a |A(?!\d{2,}))-?a/m;
  let out = "113";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t114(): void {
  const re = /B+?A{0,2}/g;
  let out = "114";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t115(): void {
  const re = /😀{2,}/is;
  let out = "115";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t116(): void {
  const re = /\W{2,}?a{2}[ c0-9]|1 {2}(?<=(?:ac){1,3}?1)(?<n1>c{2,}[^_](?:c *a{2,}?(?:\1))\k<n1>|b{2,}|_a?)/;
  let out = "116";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t117(): void {
  const re = /a[ba-c ]/iu;
  let out = "117";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t118(): void {
  const re = /(\w-(?<n2>b_((?:b\u{1F600} a)*Ba??|[_a-b0-1]){2}?)+\B)([_\nA-Z]\Wb-)(?:\4){2,}?/gu;
  let out = "118";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t119(): void {
  const re = /a-(?=[^b _]ü{2,} {2,}?)(?:aéa{2,}^){0,2}|Ab{2}/;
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
