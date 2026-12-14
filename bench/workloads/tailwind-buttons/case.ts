import { createTailwindMerge } from './upstream/src/lib/create-tailwind-merge.ts'
import { getDefaultConfig } from './upstream/src/lib/default-config.ts'

export function run(): string {
  // Start every render batch with the same empty cache and Tailwind's default groups.
  const merge = createTailwindMerge(getDefaultConfig)
  const base = 'inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium ' +
    'bg-white text-slate-800 hover:bg-slate-100 focus-visible:ring-2 md:px-5'
  const sizes = [
    'gap-1 px-2 py-1 text-xs md:px-3',
    'px-3 py-1.5 text-sm',
    'gap-3 px-6 py-3 text-lg/6 md:px-8',
    'size-9 p-2 md:p-2 rounded-full',
  ]
  const variants = [
    'bg-blue-600 text-white hover:bg-blue-700 dark:hover:bg-blue-500',
    'border bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800',
    'bg-red-600 text-white hover:bg-red-700 dark:hover:bg-red-500',
    'text-indigo-600 underline hover:text-indigo-800',
    'bg-emerald-500 text-black hover:bg-emerald-600',
  ]
  const overrides = [
    '', 'rounded-none px-1', 'w-full md:w-auto', 'p-0! gap-0', 'md:pr-2',
    'hover:dark:bg-black', 'text-base/7 font-semibold', 'rounded-xl shadow-sm',
  ]
  if (merge('px-2 py-1 md:px-4', 'p-3') !== 'md:px-4 p-3' ||
      merge('dark:hover:bg-red-600', 'hover:dark:bg-black') !== 'hover:dark:bg-black') {
    throw new Error('Invalid spacing or variant conflict')
  }

  let seed = 59321
  let hash = 5381
  let length = 0
  const buttons = 4096
  for (let i = 0; i < buttons; i++) {
    seed = (seed * 16807) % 2147483647
    const classes = merge(
      base,
      sizes[seed % sizes.length],
      variants[seed % variants.length],
      [
        (seed & 16) !== 0 && 'ring-2 ring-blue-400 bg-blue-50 text-blue-900',
        (seed & 32) !== 0 && 'opacity-50 cursor-not-allowed hover:bg-transparent',
        (seed & 64) !== 0 && 'animate-pulse pointer-events-none opacity-75',
      ],
      seed % 3 === 0 && 'min-w-[' + (80 + seed % 73) + 'px]',
      overrides[(seed >> 8) % overrides.length],
    )
    if (!classes.startsWith('inline-flex items-center ')) throw new Error('Lost base classes')
    length += classes.length
    for (let j = 0; j < classes.length; j++) hash = (hash * 33 + classes.charCodeAt(j)) | 0
    hash = (hash * 33 + classes.length) | 0
  }
  return buttons + '/' + length + '/' + (hash >>> 0)
}
