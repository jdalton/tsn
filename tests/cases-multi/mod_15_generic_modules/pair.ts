// Generic pairing module: combines two kinds of values into a Pair, and provides mapping, unwrapping and index-wise zipping.
export interface Pair<A, B> {
  first: A;
  second: B;
}

export function pair<A, B>(first: A, second: B): Pair<A, B> {
  return { first, second };
}

export function mapPair<A, B, C>(p: Pair<A, B>, fn: (first: A, second: B) => C): C {
  return fn(p.first, p.second);
}

export function swapPair<A, B>(p: Pair<A, B>): Pair<B, A> {
  return { first: p.second, second: p.first };
}

export function zip<A, B>(left: A[], right: B[]): Pair<A, B>[] {
  const size = left.length < right.length ? left.length : right.length;
  const out: Pair<A, B>[] = [];
  for (let i = 0; i < size; i++) {
    out.push(pair(left[i], right[i]));
  }
  return out;
}
