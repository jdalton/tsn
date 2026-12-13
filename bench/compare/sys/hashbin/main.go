// Go reference for sys/hashbin/main.ts: read a binary file, SHA-256 and MD5 it, 4 times.
package main

import (
	"crypto/md5"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
)

func main() {
	path := "blob.bin"
	if len(os.Args) > 1 {
		path = os.Args[1]
	}
	for i := 0; i < 4; i++ {
		buf, err := os.ReadFile(path)
		if err != nil {
			panic(err)
		}
		s := sha256.Sum256(buf)
		m := md5.Sum(buf)
		if i == 0 {
			fmt.Println(len(buf), hex.EncodeToString(s[:]), hex.EncodeToString(m[:]))
		}
	}
}
