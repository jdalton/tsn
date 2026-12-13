// Creating and discarding many small objects: build record objects into arrays batch by batch, read fields one by one to aggregate, then discard the whole batch.
// Covers: small-object allocation, field initialization, reading objects by array index, batch-level lifetimes (a whole batch lives, a whole batch dies).
package main

import "fmt"

type Rec struct {
	id  int
	a   int
	b   int
	tag int
}

func makeRec(i int) Rec {
	return Rec{id: i, a: i * 3, b: i * 5, tag: i % 7}
}

func batch(start int, n int, keep []int) (int, []int) {
	recs := make([]Rec, 0, n)
	for i := 0; i < n; i++ {
		recs = append(recs, makeRec(start+i))
	}
	acc := 0
	for i := 0; i < n; i++ {
		r := recs[i]
		if r.tag == 3 {
			acc += r.a - r.b
		} else {
			acc += r.id + r.tag
		}
	}
	keep = append(keep, acc)
	return acc, keep
}

func main() {
	keep := make([]int, 0, 600000)
	total := 0
	for b := 0; b < 600000; b++ {
		var v int
		v, keep = batch(b*64, 64, keep)
		total += v
	}

	fmt.Println("alloc", total%1000000007, "keep", len(keep), "last", keep[len(keep)-1])
}
