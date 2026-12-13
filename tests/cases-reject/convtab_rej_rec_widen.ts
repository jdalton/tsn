// expect-error: error[TSN2011]: not supported yet: conversion from dictionary with values of number representation to dictionary with values of dynamic value representation
// convtab cell Rec -> Rec: changing the element representation of a shared dictionary needs a view (design 6.4 (1)); a written
// dictionary cannot be copied without losing identity. Node prints "1" then "2".
const r: Record<string, number> = { a: 1 };
function view(x: Record<string, number | string>): number { return Object.keys(x).length; }
console.log(view(r));
r.b = 2;
console.log(view(r));
