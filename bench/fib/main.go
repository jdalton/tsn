// Recursive function calls: a naive tree-recursive fib (call count grows exponentially), plus a layer of mutual recursion.
// Covers: function-call overhead, returns, ternary expressions, boolean returns.
package main

import "fmt"

func fib(n int) int {
	if n < 2 {
		return n
	}
	return fib(n-1) + fib(n-2)
}

func isEven(n int) bool {
	if n == 0 {
		return true
	}
	return isOdd(n - 1)
}

func isOdd(n int) bool {
	if n == 0 {
		return false
	}
	return isEven(n - 1)
}

func main() {
	sum := 0
	for i := 0; i < 200; i++ {
		sum += fib(27)
	}
	sum += fib(32)

	deep := 0
	for i := 0; i < 200; i++ {
		if isEven(4000) {
			deep++
		}
	}

	fmt.Println("fib", sum, "deep", deep)
}
