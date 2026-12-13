console.log("f: load");
exports.name = "f";
exports.peer = function () { return require("./e").name; };
