// expect-error: error[TSN2031]: the program defines its own class named DataView and also uses the built-in binary data types: same name, not supported yet (rename your class)
class DataView {
  n = 1;
}
const u = new Uint8Array(2);
console.log(new DataView().n, u.length);
