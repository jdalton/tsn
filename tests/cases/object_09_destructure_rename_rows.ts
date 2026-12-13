// Tests object destructuring with renaming: map underscore-style raw rows to camelCase fields and then total them.
interface RawUser {
  user_id: number;
  user_name: string;
  login_count: number;
  last_login: string;
}

const rawRows: RawUser[] = [
  { user_id: 11, user_name: "ann", login_count: 4, last_login: "2024-01-02" },
  { user_id: 12, user_name: "ben", login_count: 0, last_login: "2023-11-30" },
  { user_id: 13, user_name: "cara", login_count: 9, last_login: "2024-02-14" },
];

let totalLogins = 0;
let activeUsers = 0;
let longestName = 0;
for (const row of rawRows) {
  const { user_id: id, user_name: name, login_count: logins, last_login: lastLogin } = row;
  totalLogins += logins;
  if (logins > 0) activeUsers++;
  if (name.length > longestName) longestName = name.length;
  console.log("id " + id + " name " + name + " logins " + logins + " last " + lastLogin);
}

const first = rawRows[0];
const { user_name: firstName, login_count: firstLogins } = first;
console.log("first " + firstName + " " + firstLogins);
console.log("totalLogins " + totalLogins + " active " + activeUsers + " longest " + longestName);
console.log("avgLogins " + (totalLogins / rawRows.length) + " rows " + rawRows.length);
