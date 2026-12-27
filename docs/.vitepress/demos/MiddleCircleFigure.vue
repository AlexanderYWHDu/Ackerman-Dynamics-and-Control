<script setup>
import { dubinsCandidates, samplePath } from '../sim/paths.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import { pathThrough } from './geometry.js'

const S = 95
const rho = 0.52
const screen = ([x, y]) => [140 + S * x, 195 - S * y]
const start = { x: 0, y: -rho, psi: 0 }
const d = 1.5
const goal = { x: d - rho, y: 0, psi: -Math.PI / 2 }
const path = dubinsCandidates(start, goal, rho).find((c) => c.name === 'LRL')
const h1 = path.segments[0].length / rho
const [c0, c1] = [[0, 0], [d, 0]]
const middle = [2 * rho * Math.sin(h1), -2 * rho * Math.cos(h1)]
const [a, b, m] = [c0, c1, middle].map(screen)
const up = m[1] < a[1]
const curve = pathThrough(samplePath(start, path.segments, rho, 0.03).map((p) => screen([p.x, p.y])))
</script>

<template>
  <Demo>
    <svg viewBox="0 0 420 260" role="img" aria-label="Three turning circles that touch each other, with their centers joined to a triangle">
      <circle v-for="(c, i) in [a, b, m]" :key="i" class="line muted thin" :cx="c[0]" :cy="c[1]" :r="S * rho" />
      <path class="line red thin" :d="pathThrough([a, m, b])" />
      <path class="line ink thin" :d="pathThrough([a, b])" />
      <path class="line green" style="stroke-width: 4" :d="curve" />
      <circle v-for="(c, i) in [a, b, m]" :key="`d${i}`" class="fill-ink" :cx="c[0]" :cy="c[1]" r="3.5" />
      <Label :x="a[0] - 16" :y="a[1] + 5" math text="c_0" />
      <Label :x="b[0] + 18" :y="b[1] + 5" math text="c_1" />
      <Label :x="m[0]" :y="m[1] + (up ? -10 : 20)" math text="c_m" />
      <Label :x="(a[0] + m[0]) / 2 - 26" :y="(a[1] + m[1]) / 2 - 4" math text="2ρ" color="red" />
      <Label :x="(b[0] + m[0]) / 2 + 28" :y="(b[1] + m[1]) / 2 - 4" math text="2ρ" color="red" />
      <Label :x="(a[0] + b[0]) / 2" :y="a[1] + (up ? 18 : -8)" math text="d" />
      <Label :x="a[0] + 30" :y="a[1] + (up ? -8 : 18)" math text="γ" />
    </svg>
    <template #caption>LRL: the middle circle touches the two others, so its center is 2ρ away from each of theirs.</template>
  </Demo>
</template>
