// Test reading error.message: the validation failure message carries fields and an error code; parse the message after catching and tally per field.
interface User {
  id: number;
  name: string;
  age: number;
  email: string;
}

const users: User[] = [];
for (let i = 0; i < 24; i++) {
  const name = i % 8 === 5 ? "" : "user" + i;
  const age = i % 9 === 4 ? -3 : i % 6 === 2 ? 150 : 18 + (i % 50);
  const email = i % 7 === 3 ? "bad-at-example" : "u" + i + "@example.com";
  users.push({ id: i, name: name, age: age, email: email });
}

function validate(u: User): void {
  if (u.name.length === 0) throw new Error("name:empty:" + u.id);
  if (u.age < 0 || u.age > 130) throw new Error("age:range:" + u.id);
  if (u.email.indexOf("@") < 0) throw new Error("email:missing_at:" + u.id);
}

let ok = 0;
let nameErrors = 0;
let ageErrors = 0;
let emailErrors = 0;
let emptyCode = 0;
let rangeCode = 0;
let missingAtCode = 0;
let unknownCode = 0;
let lastMessage = "";
let idSum = 0;

for (const u of users) {
  try {
    validate(u);
    ok++;
    idSum += u.id;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const parts: string[] = msg.split(":");
    const field = parts.length > 0 ? parts[0] : "unknown";
    const code = parts.length > 2 ? parts[1] : "unknown";
    if (field === "name") nameErrors++;
    else if (field === "age") ageErrors++;
    else if (field === "email") emailErrors++;
    if (code === "empty") emptyCode++;
    else if (code === "range") rangeCode++;
    else if (code === "missing_at") missingAtCode++;
    else unknownCode++;
    lastMessage = msg;
  }
}

console.log("users", users.length, "ok", ok, "idSum", idSum);
console.log("name", nameErrors, "age", ageErrors, "email", emailErrors);
console.log("empty", emptyCode, "range", rangeCode, "missingAt", missingAtCode, "unknown", unknownCode);
console.log("lastMessage", lastMessage);
console.log("allHandled", ok + nameErrors + ageErrors + emailErrors === users.length);
