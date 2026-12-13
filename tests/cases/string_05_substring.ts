// Tests substring: mask a phone number, split it into segments, and verify the behavior when the start/end arguments are swapped.
function mask(phone: string): string {
  if (phone.length !== 11) {
    return "invalid";
  }
  return phone.substring(0, 3) + "****" + phone.substring(7);
}

function grouped(phone: string): string {
  return phone.substring(0, 3) + "-" + phone.substring(3, 7) + "-" + phone.substring(7, 11);
}

const phones: string[] = [
  "13812345678",
  "15900001111",
  "18622223333",
  "17744445555",
  "13166667777",
  "12345",
  "19988889999",
];

const masked: string[] = [];
const groups: string[] = [];
let valid = 0;
let invalid = 0;
let lastFourSum = 0;
for (let i = 0; i < phones.length; i++) {
  const p = phones[i];
  const m = mask(p);
  if (m === "invalid") {
    invalid++;
  } else {
    valid++;
    masked.push(m);
    groups.push(grouped(p));
    lastFourSum += Number(p.substring(7));
  }
}
console.log("total", phones.length, "valid", valid, "invalid", invalid, "lastFourSum", lastFourSum);
console.log("masked", masked.join(","));
console.log("groups", groups.join(";"));
console.log("swap", "abcdef".substring(4, 1), "clamp", "abcdef".substring(-3, 2));
console.log("beyond", "abcdef".substring(4), "empty", "abcdef".substring(6, 9) === "");
