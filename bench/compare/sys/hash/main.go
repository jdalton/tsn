// Go reference for sys/hash/main.ts: read the file as text (UTF-8), hash it 3 times, print the UTF-16 length and the digests.
package main

import (
	"crypto/md5"
	"crypto/sha1"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
)

func main() {
	path := "blob.txt"
	if len(os.Args) > 1 {
		path = os.Args[1]
	}
	for i := 0; i < 3; i++ {
		raw, err := os.ReadFile(path)
		if err != nil {
			panic(err)
		}
		text := string(raw)
		n := 0
		for _, r := range text {
			if r >= 0x10000 {
				n += 2
			} else {
				n++
			}
		}
		s := sha256.Sum256([]byte(text))
		s1 := sha1.Sum([]byte(text))
		m := md5.Sum([]byte(text))
		if i == 0 {
			fmt.Println(n, hex.EncodeToString(s[:]), hex.EncodeToString(s1[:]), hex.EncodeToString(m[:]))
		}
	}
}
