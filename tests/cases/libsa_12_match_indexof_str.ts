const re = /^\/(?:(a)|(b)|(c))$/
for (const p of ['/a', '/b', '/c', '/d']) {
  const m = p.match(re)
  if (!m) { console.log('none'); continue }
  console.log(m.indexOf('', 1), m.indexOf(p.slice(1), 1), m.lastIndexOf(p.slice(1)), m.includes(p.slice(1)))
}
