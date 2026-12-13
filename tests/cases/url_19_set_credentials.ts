// Tests setting username, password: special characters in the value are encoded; addresses without a host (file:, mailto:) cannot be changed.
const u = new URL("https://example.com/repo.git");
u.username = "deploy";
console.log(u.href);
u.password = "s3cr3t";
console.log(u.href);
u.username = "user@corp";
u.password = "p:a/s?s#w d";
console.log(u.username, u.password);
console.log(u.href);
u.password = "";
console.log(u.href);
u.username = "";
console.log(u.href);
u.password = "only-pass";
console.log(u.href);

const f = new URL("file:///etc/hosts");
f.username = "root";
f.password = "x";
f.port = "22";
console.log(f.href);

const m = new URL("mailto:someone@example.com");
m.username = "x";
m.hostname = "h";
m.pathname = "/p";
console.log(m.href);

// Add a token to a cloned address.
function withToken(repo: string, token: string): string {
  const r = new URL(repo);
  r.username = "x-access-token";
  r.password = token;
  return r.href;
}
console.log(withToken("https://github.example/org/repo.git", "tok_abc123"));
console.log(withToken("https://old:creds@github.example/org/repo.git", "t/k=n+1"));
