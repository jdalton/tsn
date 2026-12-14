import { decode, encode } from './upstream/src/index.ts';

const tracks = 640;
const side = 32;
const block = 2000; // microdegrees
const scale = 1000000;

export function run(): string {
  let seed = 193753;
  function random(n: number): number {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) % n;
  }

  // Local street grids in San Francisco, London, Sydney and Tokyo.
  const latitudes = [37750000, 51480000, -33900000, 35650000];
  const longitudes = [-122470000, -160000, 151160000, 139690000];
  const dwell = new Uint32Array(latitudes.length * side * side);
  let samples = 0;
  let bytes = 0;
  let stops = 0;
  let planned = 0;
  let hash = 0;

  for (let trip = 0; trip < tracks; trip++) {
    const city = trip % latitudes.length;
    const originLat = latitudes[city];
    const originLng = longitudes[city];
    const path: number[][] = [];
    let row = random(side);
    let col = random(side);

    // One GPS fix per second. Turn at intersections and mix short pauses
    // at traffic lights with longer stops at delivery addresses.
    for (let leg = 0; leg < 14; leg++) {
      const northSouth = leg % 2 === 0;
      const from = northSouth ? row : col;
      let delta = 1 + random(4);
      if (random(2)) delta = -delta;
      if (from + delta < 0 || from + delta >= side) delta = -delta;
      const travel = Math.ceil(Math.abs(delta) * block / (80 + random(81)));
      const pause = random(3) === 0 ? 1 + random(4) : 10 + random(22);
      if (pause >= 8) planned++;
      for (let t = 1; t <= travel + pause; t++) {
        const offset = Math.round(delta * block * Math.min(t, travel) / travel);
        const lat = originLat + row * block + (northSouth ? offset : 0) + random(17) - 8;
        const lng = originLng + col * block + (northSouth ? 0 : offset) + random(17) - 8;
        path.push([lat / scale, lng / scale]);
      }
      if (northSouth) row += delta;
      else col += delta;
    }

    const encoded = encode(path, 6);
    const fixes = decode(encoded, 6);
    if (fixes.length !== path.length) throw new Error('Lost GPS samples');
    samples += fixes.length;
    bytes += encoded.length;
    for (let i = 0; i < encoded.length; i++) {
      hash = (hash * 31 + encoded.charCodeAt(i)) >>> 0;
    }

    // Group consecutive fixes within 20 microdegrees of the first fix.
    // Count stationary intervals of at least eight seconds in a heat map.
    let first = 0;
    let lat = 0;
    let lng = 0;
    for (let i = 0; i < fixes.length; i++) {
      const fix = fixes[i];
      if (fix[0] !== path[i][0] || fix[1] !== path[i][1]) throw new Error('GPS drift');
      const y = Math.round(fix[0] * scale) - originLat;
      const x = Math.round(fix[1] * scale) - originLng;
      if (i === 0 || Math.abs(y - lat) > 20 || Math.abs(x - lng) > 20) {
        first = i;
        lat = y;
        lng = x;
      }
      const elapsed = i - first;
      if (elapsed < 8) continue;
      const cell = (city * side + Math.round(lat / block)) * side + Math.round(lng / block);
      if (elapsed === 8) {
        stops++;
        dwell[cell] += 8;
      } else {
        dwell[cell]++;
      }
    }
  }

  let locations = 0;
  for (let i = 0; i < dwell.length; i++) {
    if (dwell[i] > 0) locations++;
    hash = (hash * 31 + dwell[i]) >>> 0;
  }
  if (stops !== planned || locations < 1000) throw new Error('Missing delivery stops');
  return samples + '/' + bytes + '/' + stops + '/' + locations + '/' + hash;
}
