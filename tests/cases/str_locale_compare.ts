const ks = ['z', 'a', 'list', 'List', 'b2', 'B1', 'b10', '10', '9', 'abc', 'ab', 'ABC', 'aBc', '']
console.log([...ks].sort((x, y) => x.localeCompare(y)).join(','))
console.log([...ks].sort((x, y) => y.localeCompare(x)).join(','))
console.log('a'.localeCompare('a'), 'a'.localeCompare('B'), 'B'.localeCompare('a'), 'a'.localeCompare('A'))
