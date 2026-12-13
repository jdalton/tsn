// 2D arrays and matrix multiplication: multiply two N×N matrices, then sum the result.
// Matrices use [][]float64 (rows are separate slices), matching TypeScript's number[][].
package main

import (
	"fmt"
	"math"
)

const N = 800

func makeMat(seed0 int) [][]float64 {
	m := make([][]float64, N)
	seed := seed0
	for i := 0; i < N; i++ {
		row := make([]float64, N)
		for j := 0; j < N; j++ {
			seed = (seed * 48271) % 2147483647
			row[j] = float64(seed%2000)/1000 - 1
		}
		m[i] = row
	}
	return m
}

func mul(a [][]float64, b [][]float64) [][]float64 {
	c := make([][]float64, N)
	for i := 0; i < N; i++ {
		row := make([]float64, N)
		for j := 0; j < N; j++ {
			aij := a[i][j]
			bj := b[j]
			for k := 0; k < N; k++ {
				row[k] += aij * bj[k]
			}
		}
		c[i] = row
	}
	return c
}

func main() {
	a := makeMat(12345)
	b := makeMat(6789)
	c := mul(a, b)

	sum := 0.0
	diag := 0.0
	for i := 0; i < N; i++ {
		diag += c[i][i]
		for j := 0; j < N; j++ {
			sum += c[i][j]
		}
	}

	fmt.Println("matmul", int64(math.Floor(sum*1000)), int64(math.Floor(diag*1000)), N)
}
