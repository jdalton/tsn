// String search and slicing: in a repeatedly-repeated text, use strings.Index to find all occurrences of several keywords one by one,
// and slice out a small fragment at each hit to hash its character codes. Measures the substring-scan and slice-allocation paths.
package main

import (
	"fmt"
	"strings"
)

func main() {
	base := "the quick brown fox jumps over the lazy dog and then naps "
	text := strings.Repeat(base, 20000)
	length := len(text)

	needles := []string{"the", "quick", "brown", "fox", "jumps", "over", "lazy", "dog", "naps", "and", "hen", "ox"}

	hits := 0
	hash := 0
	for round := 0; round < 30; round++ {
		for _, nd := range needles {
			pos := 0
			for {
				k := strings.Index(text[pos:], nd)
				if k < 0 {
					break
				}
				k += pos
				hits++
				end := k + 12
				if end > length {
					end = length
				}
				frag := text[k:end]
				hash = (hash + int(frag[0])*31 + len(frag) + int(frag[len(frag)-1])) % 1000000007
				pos = k + len(nd)
			}
		}
	}

	starts := 0
	if strings.HasPrefix(text, "the") {
		starts = 1
	}
	lastFox := strings.LastIndex(text, "fox")
	words := strings.Split(base, " ")
	upper := strings.ToUpper(needles[1])
	replaced := strings.Replace(text[:2000], "the", "THE", 1)
	fmt.Println("strfind", hits, hash, length, starts, lastFox, len(words), upper, len(replaced), replaced[0])
}
