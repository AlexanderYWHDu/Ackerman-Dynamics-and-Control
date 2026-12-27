<script setup>
import { dubinsCandidates, samplePath } from '../sim/paths.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import { pathThrough } from './geometry.js'

const S = 90
const screen = ([x, y]) => [30 + S * x, 215 - S * y]
const start = { x: 0.55, y: 0.05, psi: -0.35 }
const panels = [
  { name: 'LSL', goal: { x: 2.6, y: 1.5, psi: 1.9 }, last: 1, title: 'Same side: LSL' },
  { name: 'LSR', goal: { x: 2.75, y: 1.75, psi: -0.6 }, last: -1, title: 'Opposite sides: LSR' }
].map(({ name, goal, last, title }) => {
  const rho = 0.52
  const path = dubinsCandidates(start, goal, rho).find((c) => c.name === name)
  const center = (p, turn) => [p.x - turn * rho * Math.sin(p.psi), p.y + turn * rho * Math.cos(p.psi)]
  const [c0, c1] = [center(start, 1), center(goal, last)]
  const theta = start.psi + path.segments[0].length / rho
  const n = [-Math.sin(theta), Math.cos(theta)]
  const leave = [c0[0] - rho * n[0], c0[1] - rho * n[1]]
  const join = [c1[0] - last * rho * n[0], c1[1] - last * rho * n[1]]
  const ell = path.segments[1].length
  const corner = [c0[0] + ell * Math.cos(theta), c0[1] + ell * Math.sin(theta)]
  const half = (a, b, dx = 0, dy = 0) => { const [x, y] = screen([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); return { x: x + dx, y: y + dy } }
  return { title, last, rho, c0: screen(c0), c1: screen(c1), leave: screen(leave), join: screen(join), corner: screen(corner), half: { d: half(c0, c1, -8, -8), ell: half(leave, join, 12, 18), side: half(corner, c1, 20, 6), shifted: half(c0, corner, 4, 18) },
    curve: pathThrough(samplePath(start, path.segments, rho, 0.03).map((p) => screen([p.x, p.y]))), from: screen([start.x, start.y]), to: screen([goal.x, goal.y]) }
})
const line = (...points) => pathThrough(points)
</script>

<template>
  <Demo :panels="2">
    <svg v-for="p in panels" :key="p.title" viewBox="0 0 340 250" role="img" :aria-label="`${p.title}. Two turning circles and the straight line that touches both`">
      <circle v-for="(c, i) in [p.c0, p.c1]" :key="i" class="line muted thin" :cx="c[0]" :cy="c[1]" :r="S * p.rho" />
      <path class="line ink thin dashed" :d="line(p.leave, p.c0) + line(p.join, p.c1)" />
      <path v-if="p.last < 0" class="line red thin" :d="line(p.c0, p.corner, p.c1)" />
      <path class="line ink thin" :d="line(p.c0, p.c1)" />
      <path class="line green" style="stroke-width: 4" :d="p.curve" />
      <circle v-for="(c, i) in [p.c0, p.c1, p.from, p.to]" :key="`d${i}`" class="fill-ink" :cx="c[0]" :cy="c[1]" r="3.5" />
      <Label :x="p.c0[0] - 14" :y="p.c0[1] - 6" math text="c_0" />
      <Label :x="p.c1[0] + 16" :y="p.c1[1] - 6" math text="c_1" />
      <Label v-bind="p.half.d" math text="d" />
      <Label v-bind="p.half.ell" math text="ℓ" color="green" />
      <template v-if="p.last < 0">
        <Label v-bind="p.half.side" math text="2ρ" color="red" />
        <Label v-bind="p.half.shifted" math text="ℓ" color="red" />
      </template>
      <Label :x="p.from[0]" :y="p.from[1] + 20" text="start" color="muted" />
      <Label :x="p.to[0] + 9" :y="p.to[1]" text="goal" color="muted" anchor="start" />
      <Label :x="8" :y="18" anchor="start" :text="p.title" />
    </svg>
    <template #caption>Green: the path. Dashed: the radii to the points where the car leaves the first circle and joins the second. Red: the right triangle with the sides ℓ and 2ρ.</template>
  </Demo>
</template>
