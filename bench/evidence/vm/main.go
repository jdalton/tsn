// State machine / interpreter loop: the fetch-decode-execute loop of a small stack virtual machine.
// The bytecode is a fixed array computing an accumulation of fact*i*i (i descending from 200 to 1), adding each round's result to total.
// The stack and memory slots are reused across rounds; what's measured is the pure interpreter loop (switch dispatch + array reads/writes), not allocation.
//
// Instructions: 0 PUSH imm, 1 ADD, 2 MUL, 3 DUP, 4 SWAP, 5 DROP, 6 LOAD addr, 7 STORE addr,
//       8 JNZ addr, 9 SUB, 10 HALT, 11 JMP addr, 12 JLT addr (pop b, pop a, jump if a<b),
//       13 JGT addr (pop b, pop a, jump if a>b)
package main

import "fmt"

func run(prog []int, rounds int) int {
	st := make([]int, 8)
	mem := make([]int, 4)
	total := 0
	for r := 0; r < rounds; r++ {
		sp := 0
		pc := 0
		for pc < len(prog) {
			op := prog[pc]
			pc++
			switch op {
			case 0: // PUSH
				st[sp] = prog[pc]
				pc++
				sp++
			case 1: // ADD
				sp--
				st[sp-1] = st[sp-1] + st[sp]
			case 2: // MUL
				sp--
				st[sp-1] = st[sp-1] * st[sp]
			case 3: // DUP
				st[sp] = st[sp-1]
				sp++
			case 4: // SWAP
				t := st[sp-1]
				st[sp-1] = st[sp-2]
				st[sp-2] = t
			case 5: // DROP
				sp--
			case 6: // LOAD
				st[sp] = mem[prog[pc]]
				pc++
				sp++
			case 7: // STORE
				sp--
				mem[prog[pc]] = st[sp]
				pc++
			case 8: // JNZ
				sp--
				if st[sp] != 0 {
					pc = prog[pc]
				} else {
					pc++
				}
			case 9: // SUB
				sp--
				st[sp-1] = st[sp-1] - st[sp]
			case 10: // HALT
				pc = len(prog)
			case 11: // JMP
				pc = prog[pc]
			case 12: // JLT
				sp -= 2
				if st[sp] < st[sp+1] {
					pc = prog[pc]
				} else {
					pc++
				}
			case 13: // JGT
				sp -= 2
				if st[sp] > st[sp+1] {
					pc = prog[pc]
				} else {
					pc++
				}
			default:
				pc = len(prog)
			}
		}
		total += mem[1]
	}
	return total
}

func main() {
	// fact = 5! = 120 goes into mem[0] first; mem[1] is the accumulator; mem[2] is the loop variable.
	prog := []int{
		0, 1, 0, 2, 2, 0, 3, 2, 0, 4, 2, 0, 5, 2, 7, 0,
		0, 0, 7, 1,
		0, 200, 7, 2,
		6, 0, 6, 2, 2, 6, 2, 2, 6, 1, 1, 7, 1,
		6, 2, 0, 1, 9, 7, 2,
		6, 2, 0, 0, 13, 24,
		10,
	}
	fmt.Println("vm", run(prog, 30000))
}
