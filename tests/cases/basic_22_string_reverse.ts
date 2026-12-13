// Test string construction and character access: reversing a string, palindrome checks, and vowel counting.
function reverse(s: string): string {
  let out = "";
  for (let i = s.length - 1; i >= 0; i--) {
    out += s.charAt(i);
  }
  return out;
}

function isPalindrome(s: string): boolean {
  return s === reverse(s);
}

const words = ["level", "tsn", "radar", "backend", "abba"];
let palindromes = 0;
for (const w of words) {
  const p = isPalindrome(w);
  if (p) {
    palindromes++;
  }
  console.log(w, reverse(w), p);
}
console.log("palindromes", palindromes);

const text = "the quick brown fox jumps over the lazy dog";
let vowels = 0;
for (let i = 0; i < text.length; i++) {
  const c = text.charAt(i);
  if (c === "a" || c === "e" || c === "i" || c === "o" || c === "u") {
    vowels++;
  }
}
console.log("vowels", vowels, "length", text.length);

let checksum = 0;
for (let i = 0; i < text.length; i++) {
  checksum += text.charCodeAt(i) % 7;
}
console.log("checksum", checksum);
