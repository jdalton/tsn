// expect-error: error[TSN2061]: declare variable hostEnv without an implementation is not supported yet
declare const hostEnv: { name: string }
console.log(hostEnv.name)
