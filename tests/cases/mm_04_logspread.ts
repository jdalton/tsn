// console.log / console.error spread arguments: joined with spaces like Node
const show = (...args: unknown[]) => console.log(...args)
show('a', 1, true, null, undefined)
show()
const arr: string[] = ['x', 'y']
console.log(...arr)
const dyn: any[] = [1, 'two', null, undefined]
console.log('dyn', ...dyn)
const nums: number[] = [1.5, -0]
console.log('nums', ...nums)
console.error('err', 'two', 3)
console.log('done')
