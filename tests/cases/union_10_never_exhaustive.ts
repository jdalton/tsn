// Tests exhaustiveness checking: a switch covers all shapes and the default uses a never assertion as a fallback.
interface Circle {
  kind: "circle";
  radius: number;
}

interface Rect {
  kind: "rect";
  width: number;
  height: number;
}

interface Triangle {
  kind: "triangle";
  base: number;
  height: number;
}

type Shape = Circle | Rect | Triangle;

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return 3 * shape.radius * shape.radius;
    case "rect":
      return shape.width * shape.height;
    case "triangle":
      return (shape.base * shape.height) / 2;
    default: {
      const _x: never = shape;
      return _x;
    }
  }
}

function sides(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return 0;
    case "rect":
      return 4;
    case "triangle":
      return 3;
    default: {
      const _x: never = shape;
      return _x;
    }
  }
}

const shapes: Shape[] = [
  { kind: "circle", radius: 2 },
  { kind: "rect", width: 3, height: 4 },
  { kind: "triangle", base: 6, height: 5 },
  { kind: "circle", radius: 0.5 },
  { kind: "rect", width: 10, height: 2 },
  { kind: "triangle", base: 7, height: 8 },
  { kind: "rect", width: 1, height: 1 },
];

let totalArea = 0;
let totalSides = 0;
let largest = 0;
let largestKind = "";
let pieces = "";
for (const shape of shapes) {
  const a = area(shape);
  totalArea += a;
  totalSides += sides(shape);
  if (a > largest) {
    largest = a;
    largestKind = shape.kind;
  }
  const piece = shape.kind + "=" + a;
  pieces = pieces.length === 0 ? piece : pieces + "," + piece;
}
console.log("shapes", shapes.length, "totalArea", totalArea, "totalSides", totalSides);
console.log("largest", largest, "kind", largestKind);
console.log(pieces);
