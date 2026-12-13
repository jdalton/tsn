export class Node<T> { v!: T }
export class TrieRouter<T> { #node: Node<T> = new Node() }
