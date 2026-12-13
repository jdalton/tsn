// Testing types that contain themselves: constructing, reversing, and summing a singly linked list, plus traversing and counting a tree with a child-node array.
interface ListNode {
  value: number;
  next: ListNode | null;
}

interface TreeNode {
  name: string;
  size: number;
  children: TreeNode[];
}

function buildList(n: number): ListNode | null {
  let head: ListNode | null = null;
  for (let i = n; i >= 1; i--) {
    head = { value: i * 3, next: head };
  }
  return head;
}

function sumList(head: ListNode | null): number {
  let total = 0;
  let cur = head;
  while (cur !== null) {
    total += cur.value;
    cur = cur.next;
  }
  return total;
}

function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  let cur = head;
  while (cur !== null) {
    const next: ListNode | null = cur.next;
    cur.next = prev;
    prev = cur;
    cur = next;
  }
  return prev;
}

function listToString(head: ListNode | null): string {
  let out = "";
  let cur = head;
  while (cur !== null) {
    out += (out === "" ? "" : ">") + cur.value;
    cur = cur.next;
  }
  return out;
}

function makeTree(name: string, depth: number, fan: number): TreeNode {
  const node: TreeNode = { name: name, size: depth * 10 + fan, children: [] };
  if (depth > 0) {
    for (let i = 0; i < fan; i++) {
      node.children.push(makeTree(name + "." + i, depth - 1, fan - 1 > 0 ? fan - 1 : 1));
    }
  }
  return node;
}

function totalSize(node: TreeNode): number {
  let total = node.size;
  for (const child of node.children) {
    total += totalSize(child);
  }
  return total;
}

function countNodes(node: TreeNode): number {
  let count = 1;
  for (const child of node.children) count += countNodes(child);
  return count;
}

function deepest(node: TreeNode): string {
  let best = node.name;
  for (const child of node.children) {
    const candidate = deepest(child);
    if (candidate.length > best.length) best = candidate;
  }
  return best;
}

const list = buildList(8);
console.log("list", listToString(list), "sum", sumList(list));
const reversed = reverseList(list);
console.log("reversed", listToString(reversed), "sum", sumList(reversed));
console.log("empty", listToString(buildList(0)), sumList(null));

const tree = makeTree("root", 3, 3);
console.log("nodes", countNodes(tree), "size", totalSize(tree));
console.log("deepest", deepest(tree), "firstChildKids", tree.children[0].children.length);
