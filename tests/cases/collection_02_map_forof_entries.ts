// Test iterating Map.entries() with for-of: tally traffic per host and compute shares.
interface Hit {
  host: string;
  bytes: number;
}

const hosts: string[] = ["api.example.com", "cdn.example.com", "api.example.com", "docs.example.com"];
const hits: Hit[] = [];
for (let i = 0; i < 50; i++) {
  hits.push({ host: hosts[i % hosts.length], bytes: 100 + ((i * 37) % 900) });
}

const traffic = new Map<string, number>();
const requests = new Map<string, number>();
for (const hit of hits) {
  const oldBytes = traffic.get(hit.host);
  traffic.set(hit.host, oldBytes === undefined ? hit.bytes : oldBytes + hit.bytes);
  const oldCount = requests.get(hit.host);
  requests.set(hit.host, oldCount === undefined ? 1 : oldCount + 1);
}

const lineOrder: string[] = [];
for (const [host, bytes] of traffic.entries()) {
  lineOrder.push(host);
  console.log("bytes " + host + " " + bytes);
}

let totalBytes = 0;
for (const bytes of traffic.values()) {
  totalBytes += bytes;
}
console.log("total bytes " + totalBytes);
console.log("hosts " + lineOrder.length);

for (const [host, n] of requests) {
  const bytes = traffic.get(host) ?? 0;
  const share = (bytes / totalBytes) * 100;
  console.log("share " + host + " " + share.toFixed(1) + "% req " + n);
}

const firstHost = lineOrder[0];
const firstBytes = traffic.get(firstHost);
console.log("first " + firstHost + " " + firstBytes);
console.log("entries " + traffic.size + " requests " + requests.size);
