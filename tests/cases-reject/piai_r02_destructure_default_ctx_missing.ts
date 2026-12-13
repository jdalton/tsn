// expect-error: Property 'z' does not exist on type '{ k?: number | undefined; }'
// With a contextual parameter type, an element neither in that type nor given a default is still an error (tsc 7.0.2: TS2339).
const ff: (o?: { k?: number }) => void = ({ k, z } = {}) => { console.log(k, z); };
ff();
