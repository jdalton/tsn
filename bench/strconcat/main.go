// String concatenation and number-to-string:
//   A. concatenate and discard: keep appending numbers as "item<number>," and settle and restart once a certain length is reached;
//   B. individual number-to-string, taking the length and the last character's code;
//   C. joining a string array.
package main

import (
	"fmt"
	"strconv"
	"strings"
)

func main() {
	sumA := 0
	s := ""
	piece := 0
	for i := 0; i < 30000; i++ {
		s = s + "item" + strconv.Itoa(i) + ","
		piece++
		if piece == 1000 {
			sumA = (sumA + len(s)) % 1000000007
			s = ""
			piece = 0
		}
	}
	sumA = (sumA + len(s)) % 1000000007

	sumB := 0
	for i := 0; i < 12000000; i++ {
		t := strconv.Itoa((i * 7919) % 1000000)
		sumB = (sumB + len(t) + int(t[len(t)-1])) % 1000000007
	}

	parts := make([]string, 0, 5000)
	for i := 0; i < 5000; i++ {
		parts = append(parts, "k"+strconv.Itoa(i))
	}
	joined := strings.Join(parts, "-")

	fmt.Println("strconcat", sumA, sumB, len(joined), joined[0], joined[len(joined)-1], len(parts))
}
