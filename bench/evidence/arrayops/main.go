// Heavy array push and random read/write: first push 4 million numbers onto the tail (exercises growth),
// then use a Lehmer random number as the index for 20 million reads and writes.
package main

import "fmt"

func main() {
	a := make([]int, 0, 1024)
	seed := 1
	for i := 0; i < 4000000; i++ {
		seed = (seed * 48271) % 2147483647
		a = append(a, seed%1000)
	}

	n := len(a)
	acc := 0
	idx := 12345
	for i := 0; i < 20000000; i++ {
		idx = (idx * 48271) % n
		v := a[idx]
		acc += v
		a[idx] = (v + 1) % 1000
	}

	// then one sequential pass (contrast: random access vs sequential access)
	seq := 0
	for i := 0; i < n; i++ {
		seq = (seq + a[i]) % 1000000007
	}

	fmt.Println("arrayops", acc%1000000007, "seq", seq, "n", n, "head", a[0], "tail", a[n-1])
}
