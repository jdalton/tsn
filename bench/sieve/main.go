// Sieve of primes: a boolean array marks composites out, then count the primes and sum them (both integers, easy to verify).
package main

import "fmt"

func main() {
	const N = 15000000

	comp := make([]bool, N)

	count := 0
	sum := 0
	for i := 2; i < N; i++ {
		if !comp[i] {
			count++
			sum = (sum + i) % 1000000007
			for j := i * 2; j < N; j += i {
				comp[j] = true
			}
		}
	}

	// spot-check a few positions to make sure the array was really written
	spot := 0
	for i := N - 1000; i < N; i++ {
		if comp[i] {
			spot++
		}
	}

	fmt.Println("sieve", count, sum, N, spot)
}
