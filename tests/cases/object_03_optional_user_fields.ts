// Tests optional fields: email/phone/vip in the user profile may be missing; tally how many are filled in.
interface UserProfile {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  vip?: boolean;
}

const users: UserProfile[] = [
  { id: 1, name: "ann", email: "ann@example.com", vip: true },
  { id: 2, name: "ben", phone: "555-0102" },
  { id: 3, name: "cara", email: "cara@example.com", phone: "555-0103" },
  { id: 4, name: "dan" },
  { id: 5, name: "eve", vip: false },
  { id: 6, name: "finn", phone: "555-0106", vip: true },
];

function contact(u: UserProfile): string {
  if (u.email !== undefined) return u.email;
  if (u.phone !== undefined) return u.phone;
  return "none";
}

function badge(u: UserProfile): string {
  if (u.vip === true) return "VIP";
  if (u.vip === false) return "basic";
  return "unknown";
}

let withEmail = 0;
let withPhone = 0;
let vipCount = 0;
let noContact = 0;
for (const u of users) {
  if (u.email !== undefined) withEmail++;
  if (u.phone !== undefined) withPhone++;
  if (u.vip === true) vipCount++;
  const c = contact(u);
  if (c === "none") noContact++;
  console.log("user " + u.id + " " + u.name + " contact " + c + " badge " + badge(u));
}
console.log("email " + withEmail + " phone " + withPhone + " vip " + vipCount + " missing " + noContact);
console.log("contacted " + (users.length - noContact) + " of " + users.length);
