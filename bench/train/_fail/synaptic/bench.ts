// FAILS on v2: synaptic (1.1.4) — EvalError: code generation from strings (new Function) not supported yet: a network compiles its activation into a function on first use (dist/synaptic.js:578).
// synaptic: build perceptron and LSTM networks, train them with backpropagation on XOR-like and sequence data from a
// seeded generator (Math.random replaced by a deterministic one before the library is used), and activate them.
import synapticNs from "synaptic";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const syn: any = (synapticNs as any).Architect ? synapticNs : (synapticNs as any).default, { Architect, Layer, Network, Neuron, Trainer } = syn;
let mseed = 12345; Math.random = () => { mseed = (Math.imul(mseed, 1103515245) + 12345) & 0x7fffffff; return mseed / 0x80000000; };
let h = 283, acc = 0;
for (let round = 0; round < 18; round++) {
  const net = new Architect.Perceptron(2, 5 + round % 6, 1), set = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]];
  for (let i = 0; i < 2500; i++) { const [a, b, y] = set[rnd(4)]; net.activate([a, b]); net.propagate(0.3, [y]); }
  let s = set.map(([a, b]) => net.activate([a, b])[0].toFixed(6)).join(",");
  const input = new Layer(3), hidden = new Layer(6), output = new Layer(2); input.project(hidden); hidden.project(output); const custom = new Network({ input, hidden: [hidden], output });
  const data = Array.from({ length: 40 }, () => { const v = [rnd(2), rnd(2), rnd(2)]; return { input: v, output: [v[0] ^ v[1], v[1] & v[2]] }; }), res = new Trainer(custom).train(data, { rate: 0.2, iterations: 60, error: 0.0001, shuffle: false, log: 0 });
  s += "|" + res.error.toFixed(8) + ":" + res.iterations + ":" + custom.activate([1, 0, 1]).map((x: number) => x.toFixed(6)).join(",");
  const lstm = new Architect.LSTM(2, 4, 1); for (let i = 0; i < 300; i++) { const a = rnd(2), b = rnd(2); lstm.activate([a, b]); lstm.propagate(0.1, [a ^ b]); } s += "|" + lstm.activate([1, 0])[0].toFixed(6) + ":" + lstm.neurons().length;
  const A = new Neuron(), B = new Neuron(); A.project(B); for (let i = 0; i < 2000; i++) { A.activate(i % 2); B.activate(); B.propagate(0.3, i % 2); } s += "|" + B.activate().toFixed(6);
  const json = net.toJSON(), clone = Network.fromJSON(json); s += "|" + json.neurons.length + ":" + json.connections.length + ":" + clone.activate([1, 1])[0].toFixed(6);
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
