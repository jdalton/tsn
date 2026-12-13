// Sorting: extract the sort keys from an object array, then run a hand-written iterative quicksort on a numeric array
// (median of three + explicit stack, to avoid recursion-depth issues), finally verify it's sorted and compute a checksum.
package main

import "fmt"

type Item struct {
	id  int
	key int
}

func main() {
	const N = 800000
	items := make([]Item, 0, N)
	seed := 12345
	for i := 0; i < N; i++ {
		seed = (seed * 48271) % 2147483647
		items = append(items, Item{id: i, key: seed % 1000000})
	}

	// pre-sort processing: extract the keys into a separate array (a common pattern in real programs)
	keys := make([]int, 0, N)
	ids := make([]int, 0, N)
	for i := 0; i < N; i++ {
		keys = append(keys, items[i].key)
		ids = append(ids, items[i].id)
	}

	// iterative quicksort: the stack holds [lo, hi] pairs (fixed array + top index)
	stack := make([]int, 4096)
	top := 0
	stack[top] = 0
	top++
	stack[top] = N - 1
	top++
	for top > 0 {
		top--
		hi := stack[top]
		top--
		lo := stack[top]
		if lo >= hi {
			continue
		}
		i := lo
		j := hi
		mid := (lo + hi) / 2
		a := keys[lo]
		b := keys[mid]
		c := keys[hi]
		pivot := a
		if (a <= b && b <= c) || (c <= b && b <= a) {
			pivot = b
		} else if (b <= a && a <= c) || (c <= a && a <= b) {
			pivot = a
		} else {
			pivot = c
		}
		for i <= j {
			for keys[i] < pivot {
				i++
			}
			for keys[j] > pivot {
				j--
			}
			if i <= j {
				tk := keys[i]
				keys[i] = keys[j]
				keys[j] = tk
				ti := ids[i]
				ids[i] = ids[j]
				ids[j] = ti
				i++
				j--
			}
		}
		if lo < j {
			stack[top] = lo
			top++
			stack[top] = j
			top++
		}
		if i < hi {
			stack[top] = i
			top++
			stack[top] = hi
			top++
		}
	}

	sorted := true
	checksum := 0
	for i := 1; i < N; i++ {
		if keys[i] < keys[i-1] {
			sorted = false
		}
	}
	for i := 0; i < N; i++ {
		checksum = (checksum + keys[i]*((i%97)+1)) % 1000000007
	}
	fmt.Println("quicksort", sorted, keys[0], keys[N-1], checksum, len(ids))
}
