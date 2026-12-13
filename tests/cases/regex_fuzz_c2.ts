function show(m: RegExpExecArray | null): string {
  if (m === null) return "null";
  let r = m.index + ":";
  for (let i = 0; i < m.length; i++) r += "|" + (m[i] ?? "U");
  return r;
}
const inputs: string[] = ["", "a", "ab", "abc", "aaa", "abab", "AbC", "a1b2", "a b", "a\nb", "__a--", "bca", "aab", "abba", "1ab1", "a.b", "AAAb", "cba", "x", "ab\nab", "", "b", "c.BB\n", "\na\n", "c . -1-_-B", "", "", "_1  -", "-c", "Aac", "--ü日 ſ", "_ 日😀_1日日-日", "ü\ud83d_-", ".KA1\ud83dſ😀É.", "A", "ü😀", "éa1.", "b", "a", "c KAa\n", "__", "éKüA.bc 1"];
function t0(): void {
  const re = /(B(?:\1)+|\b)^|[^a-b]*?\B\W+(?:(?:[a-c]b?(?:\1)(?<n2>a*\d{1,3}?b))+[^b]{0,2}|a{2}?)/gy;
  let out = "0";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t1(): void {
  const re = /[B]{0,2}^-/;
  let out = "1";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t2(): void {
  const re = /[0-1a-bA]aA{2}|- {2}^(?:$[a\-\u00c0-\u00ff]*|b$A(?!(\db(?:\1){2}))){1,3}|c\s+?^[\-Bc]/giy;
  let out = "2";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t3(): void {
  const re = /.c{0,2}?-b{2,}/g;
  let out = "3";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t4(): void {
  const re = /Ba/is;
  let out = "4";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t5(): void {
  const re = /[\-0-90-9]_ 1/ims;
  let out = "5";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t6(): void {
  const re = /\dc??[AA]/m;
  let out = "6";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t7(): void {
  const re = /b(?:\u{1F600}(\B){2}?[^bc]{1,3}a)b/su;
  let out = "7";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t8(): void {
  const re = /a{1,3}/suy;
  let out = "8";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t9(): void {
  const re = /((\d+?c){2,}?-??(a)|(?:$(?<=(c*b+))\B(?:\1)))/gmu;
  let out = "9";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t10(): void {
  const re = /[A-Z]a{2,}/g;
  let out = "10";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t11(): void {
  const re = /(\ba)1*/gs;
  let out = "11";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t12(): void {
  const re = /((a($(A{2,}_??b{1,3}|b_a\u00e9)(B{2}|1{0,2}1_{1,3}|a)-)|日{0,2}((?:\5)+))a*a){2}|a{1,3}?(?<!c+?(\b(?:\4)[日é]*(?:\1){1,3})\s(?<!$\w))(?:A (?:\6)?$|[ſ\n](?:\3){2,})a| (?<=\B)(?:\4){1,3}?|a\W{2}$(?: (?:(?:\W)(?! {1,3}?(?=Bc{1,3}?aa?)|_|_{0,2}?b{1,3}-+?(?:\2))üA)*a)/gms;
  let out = "12";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t13(): void {
  const re = /(?:a日+)[^b\s\w]c{2,}(?!a*)|(?<=1{1,3}(?<n1>a{1,3}\k<n1>(?:\1)a{0,2}|a(?:[^A]c(?:\1)|( {2,}?b)?)){2}?(?<=\b^A-)1{0,2}?|(?:\2)+-)|[^\D]/uy;
  let out = "13";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t14(): void {
  const re = /(?<n1>\S(?:\b(?:\d|(?:\1)a(B{2,}-B{2,}A??|-a*)){0,2}?|(?:\2)a|(?<n3>a?|(cÉ{1,3})(?:\1)*)\b){1,3}(?<n5>(c1| \B){0,2}b)b|[\-\dA])\bc??/gmu;
  let out = "14";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t15(): void {
  const re = /\S*1+bb*?/g;
  let out = "15";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t16(): void {
  const re = /[é_]{0,2}-{2,}(?:b{2}(?:b?A{0,2})\u00e9(?:B[a-bAé]+){2})[0-1\-\s]/s;
  let out = "16";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t17(): void {
  const re = /(A?a*?|[\u0100-\uffff]b(?<=(?:\dA*[Baa]??)(?:\1)(?:\1)(-{1,3}?\B))(?:\1)){0,2}(?:\w{2,}\b((?<n4>(?<=a{2,})(?<!aéa{0,2})|b|(?:\4)??\d{0,2}){2,}B{2}|(?<!b)(?:\1)1$)*\b)-/sy;
  let out = "17";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t18(): void {
  const re = /(?:A[B_]*?[^\WA-B0-1](?:a(?<n1>\b(?<=Ba))ab*?)){0,2}b(?:[B\-]^|a[BA-Z])B/y;
  let out = "18";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t19(): void {
  const re = /\S(?<n1>(?:1\B\B[\-a-za])[_])*?b(?:B\u00e9a{2}?)/y;
  let out = "19";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t20(): void {
  const re = /(?:_)/isu;
  let out = "20";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t21(): void {
  const re = /[^BA-B]{2}aB{0,2}b/im;
  let out = "21";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t22(): void {
  const re = /c{1,3}?/g;
  let out = "22";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t23(): void {
  const re = /b{2,}?-b{1,3}?/;
  let out = "23";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t24(): void {
  const re = /(?![\-A-Za]B{0,2}  {0,2})/y;
  let out = "24";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t25(): void {
  const re = /((?:$_(?:\1)*?|é\B[a-caa]){2}?){2}[1\-\n]/giu;
  let out = "25";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t26(): void {
  const re = /-(?:((A(?:\1){1,3}(?:\1){1,3}|(?:\2){2}[\-A-Z]){1,3}|(?:\1)[^\n\dB]\bé*){2,}(?:\2)(?:((?!- )\Ba(?<n4>b{2,}A|-B|a-)))*){2,}?/y;
  let out = "26";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t27(): void {
  const re = /\b$c+(?:(?:(?=B{2,}b(b{2}-|a{1,3}?cb){2,}))*? {2,}?(?:(?:(?:a{2,}?aa\ud83d{1,3})a\B){0,2}?bbc|(?:(?:\1)c)+? {1,3}\u00e9(?:[^\d0-9]{0,2}){0,2}?)*?)??|[c]/g;
  let out = "27";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t28(): void {
  const re = /-[0-9\-é]Aü/;
  let out = "28";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t29(): void {
  const re = /[0-11A-Z]((?:\1)(?:\1){1,3}?(?<!((1a+É)\W{0,2}a+){1,3}?(?=(?=aa{2,}?--{0,2})b)(?![^\wb][a ](?!ba{2,} )b*)\s)|[A](?<!\B((?!__{1,3}1)){2}?(?:\3)+a))/msu;
  let out = "29";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t30(): void {
  const re = /((?=b(?:\1){0,2}B)(B(?<=(?:\1){2})\W*_|-)(?:\2)( {2}?(?=(?<n4>b{2,}BAb)+b*?(?:\3))(?:c*(?<!ab{2}c)[^a]{2,}|(a{1,3}b){2,}?(?<=ü{1,3}?)\k<n4>{2,})|(?<=b\Ba)\B$|(?<=(?<!b{2}))[\w]{2}(?<!(?<!aA))))\k<n4>*(?:(?<=[日A-Z]acé)){1,3}?\W/g;
  let out = "30";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t31(): void {
  const re = /a_Bb|B??(?<n1>[^B])b /is;
  let out = "31";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t32(): void {
  const re = /((?<!c?(?:\1){1,3}(?=c[ ]{1,3}).{2,}|a?(?:$|c*^(?:\1)|(?<! 1{1,3}|-B??)(?:\1)bc)\B)$ ^)a-|b{2}(?:\1)* {2,}|(b)\d{0,2}|((?<=\s)c1)A\s/iy;
  let out = "32";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t33(): void {
  const re = /a/isuy;
  let out = "33";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t34(): void {
  const re = /[^\-B]b([ ]\w{1,3}B+)/suy;
  let out = "34";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t35(): void {
  const re = /A(?:(?=A?\SAé{2})\W[B]+?_+)(b{2}(-[^\w\W]{1,3}\s*)((?<![^AA-B\n][0-1]a)(?:\2)a*){0,2})b/i;
  let out = "35";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t36(): void {
  const re = /(?:c{0,2}((?:(?:b* _*A)(?:\1){1,3}))a)*?/is;
  let out = "36";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t37(): void {
  const re = /Éa{2}?/iy;
  let out = "37";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t38(): void {
  const re = /Ba{0,2}((?:\1)+(?<=\B))?(\ud83d1(?:\1)?){2,}/;
  let out = "38";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t39(): void {
  const re = / ??/gmy;
  let out = "39";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t40(): void {
  const re = /(?:-{2,}?((?<n2>b{0,2}(?:\2)+(?:\2)?(?:\2){0,2})((?:\2)+|11*(?:\2)B*){2}?(?=[A-ZAé](b*? {2,}\ud83d)(?!c{2}? B|1é)) ?)(\d?[0-1b0-9](?:B|_){1,3}))/gy;
  let out = "40";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t41(): void {
  const re = /_?(c)(?<=b{2}-b{2,}?|[a]\B\d{2,}?)|(?:\1)A{0,2}(?:\1)*|(?:\1)(?<!_*?)/;
  let out = "41";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t42(): void {
  const re = /(a{2,}(?:\1)??_)(?:[ü0-1]c(?:b-)?(?:\1)).(?<n2>[^ b](?=BB+)(?:\1)(b??-[\da-b]{1,3}[^a_]{1,3})){0,2}/g;
  let out = "42";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t43(): void {
  const re = /[Bü1]1?1\b/gu;
  let out = "43";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t44(): void {
  const re = /a{0,2}?A{1,3}|\B(?<n1>\B)(?:\1)[1_]|-{1,3}?[^\s]-b+?|(^a1+a)(?:\1)B{0,2}/ms;
  let out = "44";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t45(): void {
  const re = /b-(\B-)(?:\1)|\w(?<n2>b*?){1,3}|\W|(?:\2)?[\u0100-\uffff0-9_].ü/gy;
  let out = "45";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t46(): void {
  const re = /(?:^(?:A*[A-B1\u0100-\uffff])?(?!1+(?<=b|(?:_|a1a?|c{0,2}bc{2}b{0,2}?|A__B*)-日-) a{1,3}?)|_{0,2})(([B1](b+(?:A)(?:\2))(?<n4>bb\b){1,3}?(?:\3){2}){1,3}?a{2,})[^\-_]+?(?:((?<=b{2}?)b^){0,2}-[a-za]?[AA-Z])??|-+/mu;
  let out = "46";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t47(): void {
  const re = /\w+?(?<=B*)/imu;
  let out = "47";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t48(): void {
  const re = /B?(?<!c\b(?<n1>(?:\1){1,3}?(?:\1)|b_{2,}){2,}?|(?:\u00e9{2,}|日B(?:\1))(?=(?:\1){0,2}[^A-Zc日]??)B*?)(?:\1)(?<=b|-[A])/m;
  let out = "48";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t49(): void {
  const re = /a{0,2}?(?:\B\b|\b\W+?)/;
  let out = "49";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t50(): void {
  const re = /a{2,}?/giy;
  let out = "50";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t51(): void {
  const re = /(?:b){0,2}B{0,2}/msu;
  let out = "51";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t52(): void {
  const re = /(?<!é-{1,3}?|-{0,2}(?:a)??cb) 1|-(?<!1{1,3})/i;
  let out = "52";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t53(): void {
  const re = /(?:c|a{2}b*.)([c0-9](?:\1)(?:\1))b|\B1(?<n2>_(b^\s)|(?:\2)\d+?)/m;
  let out = "53";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t54(): void {
  const re = /aÉ\B\W/i;
  let out = "54";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t55(): void {
  const re = /(B((b|.c[^a\-][a-z1 ]{2})) [A-Z\S\D])+b(?:a(?:((?:a{2,}1{2}?){2,}?)$)$(?:\B)+?)|-(?:\4)?(?:((?:_{1,3}?(?:1a{2,}?B)(?:b-{1,3}b+)(?:\2){2})-?|(?:(?:\1){2}?)(?:\5))(?:\3){0,2}[ſA])|-{2}[\-\nſ]+_|(?:\4){2,}?c+$A{2}?/s;
  let out = "55";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t56(): void {
  const re = / +?/i;
  let out = "56";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t57(): void {
  const re = /./s;
  let out = "57";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t58(): void {
  const re = /((?:\1)){2}/;
  let out = "58";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t59(): void {
  const re = /b{2,}?-{1,3} |(?<n1>[B\Da-z]Ab)*b{2,}?[a]|aA(?:\1)|(?:(?: {1,3}?)?|B(?<=a*-*)bA{0,2}?)/s;
  let out = "59";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t60(): void {
  const re = /[a-ca日]a/u;
  let out = "60";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t61(): void {
  const re = /(?:\u00e9)[^ a-b1]a_??|B_/uy;
  let out = "61";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t62(): void {
  const re = /(?:(?<n1>^((?!bc{0,2}?|__a|b+b)(aca{0,2}B{2}?){2}?|(?<=1AA{0,2}|a|c?\ud83d?)\ud83d(_a)A)A+|[a-b b]{2,} {2,}?A{1,3}))(?:\2)/y;
  let out = "62";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t63(): void {
  const re = /a (?! {1,3}?c*?)/u;
  let out = "63";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t64(): void {
  const re = /(?<=B{2,}?)$.* {2}?/;
  let out = "64";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t65(): void {
  const re = /B/i;
  let out = "65";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t66(): void {
  const re = /bB{0,2}(a\S){2}a{2}/u;
  let out = "66";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t67(): void {
  const re = /\B[\D]c{0,2}a??|a?(?:((?<n2>[^üB0-1]{1,3}(?<!_a{2}_{2,}|ba{0,2}?)|[A-Z1]{1,3}?(?! {0,2}A{1,3}1?)(?<=-a|BA*üb{2,}| {0,2}A{0,2}?a{2,})[A-B\u00c0-\u00ffc]{1,3}|B)(?:\s.(?<!Ab{1,3}ca|c))_))a_/ms;
  let out = "67";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t68(): void {
  const re = / {2,}?(a{1,3}1)-/mu;
  let out = "68";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t69(): void {
  const re = / \u{1F600}{0,2}[a-c\u00c0-\u00ff]B{2}?/uy;
  let out = "69";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t70(): void {
  const re = / a/m;
  let out = "70";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t71(): void {
  const re = /a/g;
  let out = "71";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t72(): void {
  const re = /_{1,3}([^é0-9a-c]?)(?:\1)+/gimy;
  let out = "72";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t73(): void {
  const re = /((\W(?:\1)(?=1(Aba{1,3} ?)(?:\2){1,3}_)) ?(?:\2)(?=A{2,}?[a]*$[\Db])|B\s)(?:\2)[^c]{1,3}?|(?:\d{1,3}?)*?(?:((?:\1)(?:\1)(?:\4){1,3})(?:(?:(?<n5>A)b[a-c]*\s{0,2}?|-(?! {2,}B{1,3}B)(B{1,3}a*_{2}-{0,2}?|B+É)|(?:\6)ab(Bb)*)(?:\6)?)*?|[ A-Z]){0,2}/g;
  let out = "73";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t74(): void {
  const re = /c-/su;
  let out = "74";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t75(): void {
  const re = /[^0-1A\n]/gm;
  let out = "75";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t76(): void {
  const re = /$_/iu;
  let out = "76";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t77(): void {
  const re = /.{0,2}?[ ]{1,3}B{2}?/gs;
  let out = "77";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t78(): void {
  const re = /A{2,}-*\s??A|[\- ]/is;
  let out = "78";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t79(): void {
  const re = / _c?(?!a{2,}|(?:a(?: {2,}?\S|c))((?:[^0-1\d](?<!aa??-))B{2,}-)|é(?:\1)B*)/u;
  let out = "79";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t80(): void {
  const re = /(?<!((?:(?<n2>Bb |日)\ud83d?)(\k<n2>)$|(?<n4>(?<=-A\ud83dc)b{2}?1)\b(?=(?=-|c--{0,2}?a?)[ba日](?:\2))|(?:\2)?(?:b(?:_1|a??b|ü_a?)\k<n2>)\B)(?:\3)(?<!é(?:\2)|bb?(?:\4)))((c (?<n7>[a0-1ü]{2}?A+))(?:\2){1,3}A){2}/gy;
  let out = "80";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t81(): void {
  const re = /B/imsu;
  let out = "81";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t82(): void {
  const re = / /i;
  let out = "82";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t83(): void {
  const re = /A\s[aAb](?<=-c{0,2})/m;
  let out = "83";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t84(): void {
  const re = /A[\-]??b?(?: ?.{1,3}\w{0,2}?(?:[1b]{1,3}_{2,}(?<n1>(1){2}?)\w+))/gu;
  let out = "84";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t85(): void {
  const re = /[0-9]a/s;
  let out = "85";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t86(): void {
  const re = /b_+?(?:(?=(?![^\dc1]?[a]\B[c]{0,2}?)[\-\sa]? {0,2}))b/;
  let out = "86";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t87(): void {
  const re = /\d^(?<n1>-)(?:\1){0,2}/gs;
  let out = "87";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t88(): void {
  const re = /A{1,3}_?_b{2,}|AB{2,}日(?:a\d(?:^(?<=\u00e9bc+)|(?:_(?<=-+?|B{2,}B1)(?<n1>b)|c{1,3}A(?!bA?)|(b|B)*(?=a__-)-?)[^A ü])\d+)+?/;
  let out = "88";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t89(): void {
  const re = /(?<=[b](?<![__B]{2})c{1,3}).-/y;
  let out = "89";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t90(): void {
  const re = /[ü1\D]{2,}?/u;
  let out = "90";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t91(): void {
  const re = /(?: +){1,3}(?:c(\s{2,}) ?)+?(a|ü){0,2}(?:\1)| */uy;
  let out = "91";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t92(): void {
  const re = /(?:(?:\s{2,}^|^b(?<n1>-(?<n2>aba)?A{1,3}?-|a(?:\1)_{2,}[_B]??)|(\S{0,2}?\k<n1>?b |aa(?:A _)+?(?:\3)??)|$b)(?:(?!-a+?(?:Ac{0,2}B)(?:-{2}?É{0,2}AB+?)))b??)+(?!(?:\2){2,}?\W|((?<!(-{1,3}? )(?=1b*))a{2,}(?:\1)){2,}(?:_{1,3}(?:[ ][Ac]{2} )+?\W *|b??(?:1){2,}?_+[10-1\u0100-\uffff])\k<n1>{2}?)/m;
  let out = "92";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t93(): void {
  const re = /\s{2}b/im;
  let out = "93";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t94(): void {
  const re = /(a(?:((?=é{1,3}a{0,2}-|Ab {1,3}?)|\b)a?))/mu;
  let out = "94";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t95(): void {
  const re = /\s{1,3}?É1b/ms;
  let out = "95";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t96(): void {
  const re = /(?:B{1,3} {0,2}?(?<n1>(?<n2>.{2,}?.B+c)?){2})(?:B*(_+?[A-Bc] ))*?-??./m;
  let out = "96";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t97(): void {
  const re = /a{2,}?/m;
  let out = "97";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t98(): void {
  const re = /b{0,2}?a+b|bA$|(?<n1>_😀{2}(?:\1)|\bc(?<!(?:b?)\ud83d[A]*))/ms;
  let out = "98";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t99(): void {
  const re = /(?<=a_{2}|1^)\u00e9((?:\1){2}b\w|(?!c)(?=(?:\1)).B*?)?|a/muy;
  let out = "99";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t100(): void {
  const re = /\ud83d {2,}\W1/y;
  let out = "100";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t101(): void {
  const re = /a(A{2}\Ba)(?<n2>(?:B?(?:b){2,}日)[^üa-c]{1,3} {1,3}?A|\k<n2>^\B(?<n3>(?:[^a]{0,2}?(?<=üb{1,3}?\u00e9c)){2,}\s(?<= +^\w?)))|[B A-Z](?<n4>\k<n4>[\néa-b](?:\3) )?/gsu;
  let out = "101";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t102(): void {
  const re = / ??|(?:(B\w\s{2}(?<n2>[^a-zab]{2}?_?)*)|a)_(?<n3>-?(?<n4>(?<!(?=_-a)(b+c)1?))^((?<!.a(?:\1))(?<=A{2,}?(?:aac{2,} )(?:a{1,3})\b))|[ſ]{1,3})\B/;
  let out = "102";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t103(): void {
  const re = /(?!(?<=\B| b(?![a])^)1)-{1,3}B*?/u;
  let out = "103";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t104(): void {
  const re = /(?<!\W1{2,}A|(?:\Bc)* {0,2})[ ] (?:aA{1,3}[\-ü])?/;
  let out = "104";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t105(): void {
  const re = /B+(?:[_\WB]|(?:1[^A]{2,}?b|b??\b(?:B*(?!abc{1,3}|bb)){2,}(?<!(?:A{2}c??B)c\d(b)?)|A*?)? ?(?:\1))a|(?:([^_]{0,2}b{1,3}\S\w*?|-+?([BA-Z](?:\3)?|cA*a(?:c{2,})|(-{2,}c {2} +?))b){1,3}_(?<=(?:-*[^\-é]+(?<!A+_A)\W|(?<!A{2})|(?:\3){1,3})B(?<!(?:\1)\BB)b{1,3}?)){0,2}a{1,3}((?:\3)A{2,}?)\b/;
  let out = "105";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t106(): void {
  const re = /((?:B$(?:1\wb{0,2}(?<n2>-é??b|\ud83d)))){1,3}/gmy;
  let out = "106";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t107(): void {
  const re = /(?:(a{2}[^_\s]+?((?<!B{1,3}a+)b{0,2}?(?:É)){0,2})1a){1,3}?日{2}a/u;
  let out = "107";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t108(): void {
  const re = /b/s;
  let out = "108";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t109(): void {
  const re = /_+?-\B|$/gy;
  let out = "109";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t110(): void {
  const re = /BB{0,2}\db/;
  let out = "110";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t111(): void {
  const re = /A$/i;
  let out = "111";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t112(): void {
  const re = /[\-\-]/s;
  let out = "112";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t113(): void {
  const re = /(?<n1>(?<n2>^){2,}[A]{2,}){1,3}?(?:\2)(?!( b|(?:\2)?(?:B)B{2}){2,})1+| +(?<![ ](?:.{2}(?:\3){0,2}((bc){0,2}?\k<n2>(?:AbA+a{2,}){1,3}){2,}?A){2}?(?<= [_])(?<!b(.[^1 ])))/y;
  let out = "113";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t114(): void {
  const re = /\b\d.(?<!$)|-|(?<n1>(?:\1)(?:(?:\1)[A0-1]|b[^ \-B](?<=_(?<!_B| ?)(?<!b{1,3}c)[\dA-B ]?))[\-]+?)+ ([A0-1](((?:\2){0,2}?)[A-Z]A*ü??){0,2}c)??[\S]/m;
  let out = "114";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t115(): void {
  const re = /(?:[aB][\-\W]|\B\dA([^B\u0100-\uffff](\W(?!a{0,2}? + B|bc{1,3}c{2,})[^\s])))ü-a|A+(?<=b+?(?:\1))\B(?<=_ü+?(?:\2)[^0-9])/isy;
  let out = "115";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t116(): void {
  const re = /[^\-]+-b*|A1[a]{2}/gu;
  let out = "116";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t117(): void {
  const re = /a\sBb/gm;
  let out = "117";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
  }
  console.log(out);
}
function t118(): void {
  const re = /\B[^A-Z]$(?<n1>b(?<=(?:\1)+))*/;
  let out = "118";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " T" + (re.test(s) ? 1 : 0);
  }
  console.log(out);
}
function t119(): void {
  const re = /(?:(?=😀{1,3}\S{0,2} (?<=(?<n1>\u00e9B{1,3}a{2,}?c)[A\dſ]1{2}?|(?=b{2,}|-|B{1,3}ac{2}?|Abb*)A))(?<=A{0,2} (?:\1))){0,2}?|b+/gi;
  let out = "119";
  for (const s of inputs) {
    out += " " + show(re.exec(s));
    out += " R" + s.replace(re, "[$&]");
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
