// Tests username and password: split them out of the address, special characters are encoded; the first colon separates username and password, and only after the last @ is the host.
function creds(s: string): string {
  const u = new URL(s);
  return "user=[" + u.username + "] pass=[" + u.password + "] host=[" + u.host + "]";
}

console.log(creds("http://user@host/"));
console.log(creds("http://user:pass@host/"));
console.log(creds("http://user:@host/"));
console.log(creds("http://:pass@host/"));
console.log(creds("http://:@host/"));
console.log(creds("http://@host/"));
console.log(creds("http://a:b:c@host/"));
console.log(creds("http://a@b@host/"));
console.log(creds("http://us er:pa ss@host/"));
console.log(creds("http://u/s?e#r@host/"));
console.log(creds("ftp://anonymous:me%40example.com@ftp.example.org/pub"));
console.log(creds("http://名字:密码@host/"));
console.log(creds("http://user:p[a]s|s;=@host/"));

// When the password is empty, the colon is not written in href.
console.log(new URL("http://user:@host/x").href);
console.log(new URL("http://:@host/x").href);

// Strip credentials before printing (passwords should not appear in logs).
function redact(s: string): string {
  const u = new URL(s);
  if (u.password !== "") u.password = "***";
  return u.href;
}
console.log(redact("https://deploy:hunter2@git.example.com/repo.git"));
console.log(redact("https://git.example.com/repo.git"));
