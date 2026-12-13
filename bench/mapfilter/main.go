// Filter / aggregate / pre-sort processing of an object array: a map/filter/reduce chain, plus grouping sums by department,
// and generating sort keys then taking min/max. Data is fixed pseudo-random, sizes hard-coded below.
package main

import "fmt"

type Emp struct {
	id     int
	dept   int
	salary int
}

func main() {
	const N = 200000
	emps := make([]Emp, 0, N)
	for i := 0; i < N; i++ {
		emps = append(emps, Emp{id: i, dept: i % 12, salary: 30000 + (i*7919)%70000})
	}

	r1 := 0
	r2 := 0
	r3 := 0
	r4 := 0
	r5 := 0

	for round := 0; round < 32; round++ {
		// filter -> map -> reduce: sum of doubled salaries of the highly paid, and their count
		sum := 0
		for _, e := range emps {
			if e.salary >= 70000 {
				sum += e.salary * 2
			}
		}
		r1 += sum
		cnt := 0
		for _, e := range emps {
			if e.dept == 3 {
				cnt++
			}
		}
		r2 += cnt

		// grouped sums (12 departments, using a fixed-length array as buckets)
		sums := make([]int, 12)
		for _, e := range emps {
			sums[e.dept] += e.salary
		}
		r3 += sums[round%12]

		// pre-sort processing: compute sort keys, one pass to get max/min and the count of "key doesn't increase"
		keys := make([]int, len(emps))
		for i, e := range emps {
			keys[i] = e.salary*1000 + e.id
		}
		mx := keys[0]
		mn := keys[0]
		drops := 0
		for i := 1; i < len(keys); i++ {
			if keys[i] > mx {
				mx = keys[i]
			}
			if keys[i] < mn {
				mn = keys[i]
			}
			if keys[i] < keys[i-1] {
				drops++
			}
		}
		r4 += (mx - mn) % 1000000007
		r5 += drops
	}

	// some / every / slice / concat / indexOf, one of each
	anyHigh := false
	for _, e := range emps {
		if e.salary > 99900 {
			anyHigh = true
			break
		}
	}
	allAbove := true
	for _, e := range emps {
		if e.salary < 30000 {
			allAbove = false
			break
		}
	}
	head := append([]Emp(nil), emps[:1000]...)
	larger := append(append([]Emp(nil), head...), head...)
	ids := make([]int, len(larger))
	for i, e := range larger {
		ids[i] = e.id
	}
	idx := -1
	for i, v := range ids {
		if v == ids[17] {
			idx = i
			break
		}
	}
	fmt.Println("mapfilter", r1%1000000007, r2, r3%1000000007, r4, r5, anyHigh, allAbove, len(larger), idx, len(emps))
}
