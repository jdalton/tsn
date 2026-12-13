// Closure-heavy calling: first build a batch of function values each capturing a different environment, then call them repeatedly in a loop.
// Covers: functions as values, captured variables, environment objects, indirect calls through function values, mutable captured variables.
package main

import "fmt"

func makeAdder(k int) func(int) int {
	return func(x int) int { return x + k }
}

func makeCounter(start int) func() int {
	v := start
	return func() int {
		v = v + 1
		return v
	}
}

func makeAccum(scale int) func(int, int) int {
	return func(a, b int) int { return a*scale + b }
}

func main() {
	adders := make([]func(int) int, 0, 128)
	counters := make([]func() int, 0, 128)
	accums := make([]func(int, int) int, 0, 128)
	for i := 0; i < 128; i++ {
		adders = append(adders, makeAdder(i))
		counters = append(counters, makeCounter(i))
		accums = append(accums, makeAccum(i+1))
	}

	sum := 0
	for r := 0; r < 30000000; r++ {
		i := r % 128
		sum += adders[i](r) + counters[i]() + accums[i](i, r)
	}

	fmt.Println("closures", sum%1000000007, sum)
}
