export class Node { #kids: Record<string, Node> = {} }
export class RegExpRouter { #root: Node = new Node() }
