// The object decoded by JSON.parse(s) as T is later output by JSON.stringify: keys absent from the type in the original text and the original key order must both be preserved like Node
// (read config, change one item, write it back). Extra keys are recorded in the object's side table and written out in the original order ("extra fields" in docs/reflect.md)
interface Server { host: string; port: number; tls?: boolean }
interface Config { name: string; servers: Server[]; owner: { id: number }; retries?: number }
const texts = [
  '{"name":"a","servers":[{"host":"h","port":1}],"owner":{"id":1}}',
  '{"$schema":"x.json","name":"a","servers":[{"port":2,"host":"h2","comment":"main","tls":true}],"owner":{"id":1,"email":"e@x"},"extra":[1,{"k":null}]}',
  '{"servers":[],"name":"b","owner":{"id":7},"retries":3,"z":"last"}',
  '{"name":"c","servers":[{"host":"h","port":1,"1":"num-key"}],"owner":{"id":2}}',
];
for (const t of texts) {
  const c = JSON.parse(t) as Config;
  c.name = c.name.toUpperCase();
  for (const s of c.servers) s.port += 1000;
  if (c.retries === undefined) c.retries = 0;
  c.owner.id++;
  console.log(JSON.stringify(c));
}
const c2 = JSON.parse(texts[1]) as Config;
c2.servers.push({ host: "new", port: 9 });
console.log(JSON.stringify(c2, null, 2));
