// expect-error: error[TSN2011]: not supported yet: conversion from instance of class Res representation to nullable object representation
// convtab cell Cls -> Obj: clsbag.rs copies a class instance into an all-optional options object, but only for a non-nullable
// source; `i?: Init` adds the nullable layer and the conversion is refused. Node prints "200 OK undefined".
class Res { status: number = 200; statusText: string = 'OK'; }
interface Init { status?: number; statusText?: string }
function read(i?: Init): string { return String(i?.status) + ' ' + i?.statusText; }
console.log(read(new Res()), read());
