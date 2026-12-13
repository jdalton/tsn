export {};
// Node 24's JSON has isRawJSON (true only for objects made by JSON.rawJSON; openai's client probes it as a value). v2's JSON
// had neither, so `typeof isRawJSON` was "undefined" and the probe took another path.
const isRawJSON = (JSON as typeof JSON & { isRawJSON?: (value: unknown) => boolean }).isRawJSON;
console.log(typeof isRawJSON, isRawJSON?.({ rawJSON: "true" }), isRawJSON?.({}), isRawJSON?.(1));
console.log(Object.keys(JSON).join(","));
