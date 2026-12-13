exports = module.exports = stringify
exports.getSerialize = serializer
function stringify(obj) { return JSON.stringify(obj) + "/" + serializer() }
function serializer() { return "ser" }
