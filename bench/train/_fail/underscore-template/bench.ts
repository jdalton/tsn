// underscore _.template: compiles the template with `new Function`, which v2 does not support (EvalError).
import _ from "underscore";

let h = 0;
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const tpl = _.template("<ul><% _.each(items, function (it, i) { %><li class=\"<%= i % 2 ? 'odd' : 'even' %>\"><%- it.name %> (<%= it.score %>)</li><% }); %></ul><p><%= title %></p>");
for (let i = 0; i < 300; i++) h = hash(h, tpl({ title: "T" + i, items: [{ name: "a" + i, score: i }, { name: "<b>", score: i }] }));
console.log("hash", h);
