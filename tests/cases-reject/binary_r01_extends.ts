// expect-error: error[TSN2001]: extending Uint8Array is not supported yet
class MyBytes extends Uint8Array {
  extra = 1;
}
console.log(new MyBytes(2).length);
