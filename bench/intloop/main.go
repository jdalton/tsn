// Tight integer loop: Lehmer random-number generator x = x * 48271 % 2147483647, all intermediate values stay within 2^53,
// so all three sides can compute it exactly with integers. The second loop is pure add/subtract/multiply and modulo.
package main

import "fmt"

func main() {
	x := 1
	acc := 0
	for i := 0; i < 20000000; i++ {
		x = (x * 48271) % 2147483647
		if x%2 == 0 {
			acc++
		}
	}

	s := 0
	for i := 0; i < 20000000; i++ {
		s = (s + i*3 + 7) % 999983
	}

	fmt.Println("acc", acc, "s", s, "x", x)
}
