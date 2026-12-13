// Testing optional fields: an optional field absent from the original is undefined and skipped on output; null and undefined are kept distinct; nested optional objects.
interface Profile { bio?: string; age?: number; site?: string | null }
interface User { id: number; name: string; email?: string; active?: boolean; profile?: Profile; nick: string | null; last?: number }

function show(u: User): string {
  const parts: string[] = ["#" + u.id, u.name];
  parts.push(u.email === undefined ? "no-email" : u.email);
  parts.push(u.active === undefined ? "active?" : u.active ? "active" : "inactive");
  parts.push(u.nick === null ? "no-nick" : u.nick);
  if (u.profile) {
    parts.push("bio=" + (u.profile.bio ?? "-"));
    parts.push("age=" + (u.profile.age ?? -1));
    parts.push("site=" + (u.profile.site === null ? "null" : u.profile.site === undefined ? "undef" : u.profile.site));
  } else {
    parts.push("no-profile");
  }
  return parts.join(" ");
}

const texts: string[] = [
  '{"id":1,"name":"full","email":"f@x.io","active":true,"profile":{"bio":"hi","age":30,"site":"x.io"},"nick":"ff"}',
  '{"id":2,"name":"bare","nick":null}',
  '{"id":3,"name":"partial","active":false,"profile":{},"nick":"pp"}',
  '{"id":4,"name":"nullsite","email":"","profile":{"age":0,"site":null},"nick":null}',
];
for (const t of texts) {
  const u = JSON.parse(t) as User;
  console.log(show(u));
  console.log(JSON.stringify(u));
}

const made: User = { id: 9, name: "made", nick: null };
console.log(JSON.stringify(made), show(made));
made.last = 5;
console.log(JSON.stringify(made));

const withUndef: User = { id: 10, name: "explicit", email: undefined, active: undefined, profile: { bio: undefined, age: 5 }, nick: "n" };
console.log(JSON.stringify(withUndef));
console.log(JSON.stringify(withUndef, null, 2));

const back = JSON.parse(JSON.stringify(withUndef)) as User;
console.log(back.email === undefined, back.active === undefined, back.profile !== undefined, back.profile ? back.profile.age : -1, back.profile ? back.profile.bio === undefined : false);

const users = JSON.parse('[{"id":1,"name":"a","nick":null},{"id":2,"name":"b","email":"b@b","nick":"bb"},{"id":3,"name":"c","active":true,"nick":null}]') as User[];
let withEmail = 0;
let actives = 0;
for (const u of users) {
  if (u.email !== undefined) withEmail++;
  if (u.active) actives++;
}
console.log(users.length, withEmail, actives, JSON.stringify(users));
