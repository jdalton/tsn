// expect-error: error[TSN2099]: using a whole enum as a value (passing it around, Object.keys and the like) is not supported yet
enum Color { Red, Green }
console.log(Object.keys(Color).length);
