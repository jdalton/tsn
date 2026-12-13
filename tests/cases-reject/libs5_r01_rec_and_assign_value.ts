// expect-error: error[TSN2024]: &&= on a dictionary key: the result is undefined when the key is missing, which this value representation cannot hold
// Using the result of &&= on a dictionary key: when the key is absent the result is undefined, which the number representation can't hold; explicitly rejected.
const counts: Record<string, number> = { x: 0 }
const w = (counts['w'] &&= 3)
console.log(w)
