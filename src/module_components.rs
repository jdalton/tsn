//! Static module cycles in the emitted program. A checked build consumes the
//! TypeScript resolver's certificate. A standalone Rust build uses Tarjan.
use std::io::{BufRead, Error, Read, Result};

pub fn native_ranks(edges: &[Vec<u32>]) -> Vec<usize> {
    let mut ranks = vec![0; edges.len()];
    for (rank, component) in crate::predict::sccs(edges.len(), edges).into_iter().rev().enumerate() {
        for v in component { ranks[v as usize] = rank; }
    }
    ranks
}

// An increasing edge in DFS postorder points back to an ancestor. That
// ancestor's hoisted functions can expose any later dependency in the span,
// even an acyclic sibling. For instance B calls A.read() while A imports B
// then C. C has not run yet, even if it imports nothing. Only take spans in
// one evaluation order at a time: separate lazy loads have no common order.
pub fn mark_exposed(edges: &[Vec<u32>], ranks: &[usize], order: &[usize], mut mark: impl FnMut(usize)) {
    let mut last = rustc_hash::FxHashMap::default();
    for (i, &v) in order.iter().enumerate() {
        last.insert(ranks[v], i);
    }
    let mut end = 0;
    for (i, &v) in order.iter().enumerate() {
        let until = last[&ranks[v]];
        if until > i { end = end.max(until + 1); }
        if i < end || edges[v].contains(&(v as u32)) { mark(v); }
    }
}

// Ranks cannot increase and then return along a path. Conversely, paths
// to and from one representative witness mutual reachability inside each
// rank. These two conditions exclude both splits and spurious merges.
fn valid(edges: &[Vec<u32>], ranks: &[usize]) -> bool {
    let n = edges.len();
    if ranks.len() != n || ranks.iter().any(|&r| r >= n) { return false; }
    let mut roots = vec![None; n];
    let mut reverse = vec![Vec::new(); n];
    for (u, row) in edges.iter().enumerate() {
        roots[ranks[u]] = Some(u);
        for &v in row {
            let v = v as usize;
            if ranks[u] > ranks[v] { return false; }
            reverse[v].push(u as u32);
        }
    }
    // Each pass touches every vertex and edge at most once across all ranks.
    let mut stack = Vec::new();
    for graph in [edges, reverse.as_slice()] {
        let mut seen = vec![false; n];
        for &root in roots.iter().flatten() {
            seen[root] = true;
            stack.push(root);
            while let Some(u) = stack.pop() {
                for &v in &graph[u] {
                    let v = v as usize;
                    if ranks[u] == ranks[v] && !seen[v] {
                        seen[v] = true;
                        stack.push(v);
                    }
                }
            }
        }
        if seen.contains(&false) { return false; }
    }
    true
}

pub fn read_ranks(reader: &mut impl BufRead, edges: &[Vec<u32>]) -> Result<Vec<usize>> {
    let bad = || Error::other("invalid module component certificate");
    let mut line = Vec::new();
    // Bound a bad helper's output before allocating or decoding its fields.
    let limit = 10 + edges.len() as u64 * 11;
    reader.take(limit).read_until(b'\n', &mut line)?;
    let line = std::str::from_utf8(&line).map_err(|_| bad())?.strip_suffix('\n').ok_or_else(bad)?;
    let mut parts = line.split(' ');
    if parts.next() != Some("TSN-SCC/1") { return Err(bad()); }
    let mut ranks = Vec::with_capacity(edges.len());
    for _ in edges {
        let part = parts.next().ok_or_else(bad)?;
        let rank: u32 = part.parse().map_err(|_| bad())?;
        if part != rank.to_string() { return Err(bad()); }
        ranks.push(rank as usize);
    }
    if parts.next().is_some() || !valid(edges, &ranks) { return Err(bad()); }
    Ok(ranks)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accept_exactly_topologically_ranked_partitions() {
        for n in 1..=3usize {
            for bits in 0..1usize << (n * n) {
                let mut g = vec![vec![]; n];
                let mut reach = vec![vec![false; n]; n];
                for u in 0..n {
                    reach[u][u] = true;
                    for v in 0..n {
                        if bits & (1 << (u * n + v)) != 0 {
                            g[u].push(v as u32);
                            reach[u][v] = true;
                        }
                    }
                }
                for k in 0..n {
                    for u in 0..n {
                        for v in 0..n {
                            reach[u][v] = reach[u][v] || (reach[u][k] && reach[k][v]);
                        }
                    }
                }
                assert!(valid(&g, &native_ranks(&g)));
                for code in 0..n.pow(n as u32) {
                    let r: Vec<_> = (0..n).map(|i| (code / n.pow(i as u32)) % n).collect();
                    let expected = (0..n).all(|u| (0..n).all(|v| {
                        (!reach[u][v] || r[u] <= r[v]) && ((r[u] == r[v]) == (reach[u][v] && reach[v][u]))
                    }));
                    assert_eq!(valid(&g, &r), expected, "{g:?} {r:?}");
                }
            }
        }
    }

    #[test]
    fn exposed_sibling_and_independent_plans() {
        let g = vec![vec![], vec![3], vec![], vec![1, 2], vec![4], vec![]];
        let r = native_ranks(&g);
        let mut got = vec![];
        mark_exposed(&g, &r, &[0, 1, 2, 3], |v| got.push(v));
        mark_exposed(&g, &r, &[4, 5], |v| got.push(v));
        assert_eq!(got, [1, 2, 3, 4]);
    }

    #[test]
    fn certificate_framing() {
        let g = [vec![1], vec![]];
        assert_eq!(read_ranks(&mut &b"TSN-SCC/1 0 1\n"[..], &g).unwrap(), [0, 1]);
        assert!(read_ranks(&mut &b"TSN-SCC/1\n"[..], &[]).unwrap().is_empty());
        for body in ["0 1", "0 1 1\n", "0\n", "0 2\n", "1 0\n", "0 0\n", "00 1\n", "0 +1\n", "0 1\r\n"] {
            assert!(read_ranks(&mut format!("TSN-SCC/1 {body}").as_bytes(), &g).is_err());
        }
    }

    // Independent oracle: a nonempty walk from the same or an earlier
    // vertex can reach this binding before the module finishes. Check
    // the actual span scan against reachability on all small DFS forests.
    #[test]
    fn early_reads_follow_postorder_reachability() {
        fn visit(u: usize, g: &[Vec<u32>], seen: &mut [bool], out: &mut Vec<usize>) {
            if std::mem::replace(&mut seen[u], true) { return; }
            for &v in &g[u] { visit(v as usize, g, seen, out); }
            out.push(u);
        }
        for n in 0..=4usize {
            for bits in 0..1usize << (n * n) {
                let mut g = vec![vec![]; n];
                let mut reach = [[false; 4]; 4];
                for u in 0..n {
                    for v in 0..n {
                        if bits & (1 << (u * n + v)) != 0 {
                            g[u].push(v as u32);
                            reach[u][v] = true;
                        }
                    }
                }
                for k in 0..n {
                    for u in 0..n {
                        for v in 0..n {
                            reach[u][v] |= reach[u][k] && reach[k][v];
                        }
                    }
                }
                let mut order = vec![];
                let mut seen = [false; 4];
                for u in 0..n { visit(u, &g, &mut seen, &mut order); }
                let mut marked = [false; 4];
                let ranks = native_ranks(&g);
                assert!(valid(&g, &ranks));
                mark_exposed(&g, &ranks, &order, |v| marked[v] = true);
                for (i, &v) in order.iter().enumerate() {
                    let expected = order[..=i].iter().any(|&u| reach[u][v]);
                    assert_eq!(marked[v], expected, "{g:?} {order:?} {v}");
                }
            }
        }
    }
}
