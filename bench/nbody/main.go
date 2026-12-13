// n-body simulation: 40 bodies, each time step computes the pairwise gravitational acceleration (a softening parameter avoids the singularity),
// then advances position and velocity with symplectic Euler. Pure float-intensive computation; finally prints the total energy (integerized).
package main

import (
	"fmt"
	"math"
)

type Body struct {
	x, y, z    float64
	vx, vy, vz float64
	mass       float64
}

const NB = 40
const STEPS = 40000
const DT = 0.001
const SOFT = 0.01
const G = 1.0

var seed = 42

func rnd() float64 {
	seed = (seed * 48271) % 2147483647
	return float64(seed) / 2147483647
}

func main() {
	bodies := make([]Body, 0, NB)
	for i := 0; i < NB; i++ {
		bodies = append(bodies, Body{
			x:    rnd()*2 - 1,
			y:    rnd()*2 - 1,
			z:    rnd()*2 - 1,
			vx:   (rnd() - 0.5) * 0.1,
			vy:   (rnd() - 0.5) * 0.1,
			vz:   (rnd() - 0.5) * 0.1,
			mass: 0.5 + rnd(),
		})
	}

	// acceleration buffers, reused across steps to avoid per-step allocation
	ax := make([]float64, NB)
	ay := make([]float64, NB)
	az := make([]float64, NB)

	for s := 0; s < STEPS; s++ {
		for i := 0; i < NB; i++ {
			bi := bodies[i]
			sx := 0.0
			sy := 0.0
			sz := 0.0
			for j := 0; j < NB; j++ {
				if i != j {
					bj := bodies[j]
					dx := bj.x - bi.x
					dy := bj.y - bi.y
					dz := bj.z - bi.z
					d2 := dx*dx + dy*dy + dz*dz + SOFT
					inv := 1 / (d2 * math.Sqrt(d2))
					sx += dx * inv * bj.mass
					sy += dy * inv * bj.mass
					sz += dz * inv * bj.mass
				}
			}
			ax[i] = sx * G
			ay[i] = sy * G
			az[i] = sz * G
		}
		for i := 0; i < NB; i++ {
			b := bodies[i]
			b.vx = b.vx + ax[i]*DT
			b.vy = b.vy + ay[i]*DT
			b.vz = b.vz + az[i]*DT
			b.x = b.x + b.vx*DT
			b.y = b.y + b.vy*DT
			b.z = b.z + b.vz*DT
			bodies[i] = b
		}
	}

	ke := 0.0
	pe := 0.0
	for i := 0; i < NB; i++ {
		b := bodies[i]
		ke += 0.5 * b.mass * (b.vx*b.vx + b.vy*b.vy + b.vz*b.vz)
		for j := i + 1; j < NB; j++ {
			c := bodies[j]
			dx := c.x - b.x
			dy := c.y - b.y
			dz := c.z - b.z
			d := math.Sqrt(dx*dx + dy*dy + dz*dz + SOFT)
			pe -= (b.mass * c.mass) / d
		}
	}

	energy := ke + pe
	fmt.Println("nbody", int64(math.Floor(energy*1000000)), int64(math.Floor(ke*1000000)), int64(math.Floor(pe*1000000)), NB, STEPS)
}
