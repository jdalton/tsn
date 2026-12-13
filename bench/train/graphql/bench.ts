// graphql: build a schema from SDL, attach resolvers over generated in-memory data, and run generated queries synchronously
// (parse, validate, execute with variables, fragments, aliases, directives, lists and nested objects); print documents and
// introspect the schema.
import { buildSchema, parse, validate, execute, print, visit, graphqlSync, introspectionFromSchema, printSchema, GraphQLError } from "graphql";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const schema = buildSchema(`
  enum Role { ADMIN USER GUEST }
  interface Node { id: ID! }
  type User implements Node { id: ID! name: String! role: Role! age: Int posts(first: Int = 3, tag: String): [Post!]! friends: [User!]! }
  type Post implements Node { id: ID! title: String! score: Float! tags: [String!]! author: User! comments(minLikes: Int): [Comment!]! }
  type Comment { text: String! likes: Int! by: User }
  union SearchResult = User | Post
  input Range { min: Float max: Float }
  type Query { user(id: ID!): User users(role: Role, limit: Int): [User!]! post(id: ID!): Post search(text: String!, range: Range): [SearchResult!]! node(id: ID!): Node stats: String! }
`);
const users: any[] = [], posts: any[] = [];
for (let i = 0; i < 60; i++) users.push({ __typename: "User", id: "u" + i, name: word() + " " + word(), role: ["ADMIN", "USER", "GUEST"][rnd(3)], age: rnd(4) == 0 ? null : 18 + rnd(60), friendIds: [rnd(60), rnd(60), rnd(60)] });
for (let i = 0; i < 400; i++) { const cs: any[] = []; const n = rnd(5); for (let k = 0; k < n; k++) cs.push({ text: word() + " " + word(), likes: rnd(50), by: rnd(5) == 0 ? null : users[rnd(60)] }); posts.push({ __typename: "Post", id: "p" + i, title: word() + " " + word() + " " + word(), score: rnd(1000) / 10, tags: [word(), word()], authorId: rnd(60), commentList: cs }); }
for (const u of users) { u.friends = () => u.friendIds.map((i: number) => users[i]); u.posts = ({ first, tag }: any) => posts.filter((p) => users[p.authorId] === u && (!tag || p.tags.includes(tag))).slice(0, first); }
for (const p of posts) { p.author = () => users[p.authorId]; p.comments = ({ minLikes }: any) => p.commentList.filter((c: any) => minLikes == null || c.likes >= minLikes); }
const root = {
  user: ({ id }: any) => users.find((u) => u.id === id), users: ({ role, limit }: any) => users.filter((u) => !role || u.role === role).slice(0, limit ?? 100), post: ({ id }: any) => posts.find((p) => p.id === id),
  search: ({ text, range }: any) => [...users.filter((u) => u.name.includes(text)), ...posts.filter((p) => p.title.includes(text) && (!range || ((range.min == null || p.score >= range.min) && (range.max == null || p.score <= range.max))))].slice(0, 20),
  node: ({ id }: any) => (id[0] == "u" ? users.find((u) => u.id === id) : posts.find((p) => p.id === id)), stats: () => { throw new GraphQLError("stats unavailable"); },
};
const queries = [
  "query Q($id: ID!, $n: Int = 2) { user(id: $id) { ...U posts(first: $n) { id title score tags comments(minLikes: 10) { text likes by { name } } } friends { name friends { name role } } } }\nfragment U on User { id name role age }",
  "query($role: Role, $withAge: Boolean!) { admins: users(role: $role, limit: 8) { id name age @include(if: $withAge) posts(first: 1) { title author { id } } } all: users(limit: 3) { __typename name } }",
  "query($text: String!, $range: Range) { search(text: $text, range: $range) { __typename ... on User { name role } ... on Post { title score author { name } } } }",
  "query($id: ID!) { node(id: $id) { id ... on Post { title comments { likes } } ... on User { name } } stats }",
  "{ post(id: \"p7\") { title nope } }", "query($id: ID!) { user(id: $id) { name } } query Other { stats }",
];
const docs = queries.map((q) => parse(q));
let h = 71, bytes = 0, errors = 0, fields = 0;
for (let i = 0; i < 2500; i++) {
  const k = i % queries.length;
  const vars: any = k == 0 ? { id: "u" + rnd(60), n: 1 + rnd(4) } : k == 1 ? { role: ["ADMIN", "USER", "GUEST"][rnd(3)], withAge: rnd(2) == 0 } : k == 2 ? { text: word().slice(0, 3), range: rnd(2) == 0 ? { min: rnd(50), max: 50 + rnd(50) } : null } : { id: (rnd(2) == 0 ? "u" : "p") + rnd(60) };
  let res: any;
  if (i % 5 == 0) res = graphqlSync({ schema, source: queries[k], rootValue: root, variableValues: vars, operationName: k == 5 ? "Other" : undefined });
  else { const errs = validate(schema, docs[k]); if (errs.length) { errors += errs.length; h = hash(h, errs[0].message); continue; } res = execute({ schema, document: docs[k], rootValue: root, variableValues: vars, operationName: k == 5 ? "Other" : undefined }); }
  if (res.errors) { errors += res.errors.length; h = hash(h, res.errors[0].message + JSON.stringify(res.errors[0].path ?? null)); }
  const text = JSON.stringify(res.data ?? null); bytes += text.length; if (i % 4 == 0) h = hash(h, text);
}
for (const d of docs) { const printed = print(d); bytes += printed.length; h = hash(h, printed); visit(d, { Field(node) { fields++; return undefined; }, Variable: { leave(node) { fields += node.name.value.length; } } }); }
const intro = introspectionFromSchema(schema); h = hash(h, printSchema(schema) + intro.__schema.types.length);
console.log("bytes", bytes, "errors", errors, "fields", fields, "hash", h);
