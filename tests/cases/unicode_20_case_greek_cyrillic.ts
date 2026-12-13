// Tests case of Greek and Cyrillic letters: word-final Σ becomes ς, accented letters, and one-to-many mappings.
console.log("αβγδε ζηθικ λμνξο πρστυ φχψω".toUpperCase(), "ΑΒΓΔΕ ΖΗΘΙΚ ΛΜΝΞΟ ΠΡΣΤΥ ΦΧΨΩ".toLowerCase());
console.log("ΟΔΥΣΣΕΥΣ".toLowerCase(), "ΣΟΦΟΣ ΣΟΦΟΣ.".toLowerCase(), "Σ".toLowerCase(), "ΑΣ".toLowerCase(), "ΑΣΑ".toLowerCase(), "Α Σ".toLowerCase());
console.log("ΑΣ'".toLowerCase(), "ΑΣ'Α".toLowerCase(), "Σ'Α".toLowerCase(), "ΑΣ́".toLowerCase(), "ΆΣ".toLowerCase(), "ΑΣ😀".toLowerCase(), "😀Σ".toLowerCase());
console.log("ς σ".toUpperCase(), "άέήίόύώ ϊϋ ΐΰ".toUpperCase(), "ΆΈΉΊΌΎΏ ΪΫ".toLowerCase(), "ΐ".toUpperCase().length, "ΰ".toUpperCase().length);
console.log("ᾳ ῃ ῳ ᾀ ᾼ ῌ ῼ".toUpperCase(), "ᾈ ᾼ ῌ ῼ".toLowerCase(), "ϐ ϑ ϕ ϖ ϰ ϱ ϵ".toUpperCase(), "ϴ".toLowerCase());
console.log("привет, мир! ёжик".toUpperCase(), "ПРИВЕТ, МИР! ЁЖИК".toLowerCase(), "їєґі ЇЄҐІ".toUpperCase(), "їєґі ЇЄҐІ".toLowerCase());
console.log("ђѓѕјљњћќўџ".toUpperCase(), "ЂЃЅЈЉЊЋЌЎЏ".toLowerCase(), "ҚҒҢӨҮҰ".toLowerCase(), "қғңөүұ".toUpperCase(), "Ӏ ӏ".toUpperCase(), "Ӏ ӏ".toLowerCase());
console.log("հայերեն".toUpperCase(), "ՀԱՅԵՐԵՆ".toLowerCase(), "և".toUpperCase(), "ქართული".toUpperCase(), "ᲥᲐᲠᲗᲣᲚᲘ".toLowerCase(), "𐐨𐑏".toUpperCase(), "𐐀𐐧".toLowerCase());
const names: string[] = ["Αθήνα", "ΘΕΣΣΑΛΟΝΙΚΗ", "Москва", "САНКТ-ПЕТЕРБУРГ", "Київ", "Ὀδυσσεύς"];
for (const n of names) console.log(n.toUpperCase(), n.toLowerCase(), n.toUpperCase().length - n.length);
