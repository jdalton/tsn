// Tight floating-point loop: Newton's method for square root (6 iterations per round), and another loop computing the dot product of two arrays.
package main

import (
	"fmt"
	"math"
)

func main() {
	acc := 0.0
	for i := 1; i <= 40000000; i++ {
		x := float64(i) * 0.5
		v := x
		for k := 0; k < 6; k++ {
			v = 0.5 * (v + x/v)
		}
		acc += v
	}

	a := make([]float64, 0, 1000000)
	b := make([]float64, 0, 1000000)
	for i := 0; i < 1000000; i++ {
		a = append(a, float64(i)*0.5-100)
		b = append(b, 1/float64(i+1))
	}
	dot := 0.0
	for r := 0; r < 10; r++ {
		for i := 0; i < len(a); i++ {
			dot += a[i] * b[i]
		}
	}

	fmt.Println("acc", int64(math.Floor(acc/1000)), "dot", int64(math.Floor(dot*1000)))
}
