// Reference: the Go standard library's crypto/sha1 (assembly on amd64, uses SHA-NI when available). Not the same implementation as noble's; just a reference for "how fast sha1 can be on this machine".
package main

import (
	"crypto/sha1"
	"encoding/hex"
	"fmt"
	"os"
	"time"
)

func main() {
	const N = 32 * 1024 * 1024
	data := make([]byte, N)
	x := 12345
	for i := 0; i < N; i++ {
		x = (x * 48271) % 2147483647
		data[i] = byte(x & 255)
	}
	sha1.Sum(data[:1024*1024])
	t0 := time.Now()
	h := sha1.Sum(data)
	dt := time.Since(t0).Milliseconds()
	fmt.Println("sha1", hex.EncodeToString(h[:]))
	fmt.Fprintf(os.Stderr, "ms %d\n", dt)
}
