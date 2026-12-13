// Originally in cases-reject (expected error: reviver); w-libs4 added support for JSON.parse's reviver (see rt/tsn_json.h tsn_json_parse_revive)
const v = JSON.parse('{"a":1}', (k, x) => x);
console.log(v.a);
