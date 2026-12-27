<script setup>
import { computed, ref } from 'vue'
import { randomSource, wrap } from '../sim/estimation.js'
import { lidar, particleFilter } from '../sim/mapping.js'
import Demo from './Demo.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { DEG, format } from './geometry.js'
import { MOVES, ROOM, ROUTE, SIZE, isFloor } from './rooms.js'

const S = 90
const [WIDTH, HEIGHT] = [SIZE[0] * S, SIZE[1] * S]
const X = (x) => S * x
const Y = (y) => HEIGHT - S * y
const count = ref('1000')
const start = ref('anywhere')
const step = ref(0)
const seed = ref(4)
const random = randomSource(9)
const scans = ROUTE.slice(1).map((pose) => lidar(ROOM, pose, { rays: 72, noise: 0.02, random }))
const run = computed(() => particleFilter({
  walls: ROOM, size: SIZE, free: isFloor, moves: MOVES, scans, count: Number(count.value), start: start.value === 'known' ? ROUTE[0] : null, seed: seed.value
}))
const now = computed(() => run.value[step.value])
const truth = computed(() => ROUTE[step.value])
const mean = computed(() => {
  let [x, y, s, c] = [0, 0, 0, 0]
  for (const p of now.value.particles) { x += p.w * p.x; y += p.w * p.y; s += p.w * Math.sin(p.psi); c += p.w * Math.cos(p.psi) }
  return { x, y, psi: Math.atan2(s, c) }
})
/** Short strokes in three groups by weight, so that likely particles stand out */
const groups = computed(() => {
  const top = Math.max(...now.value.particles.map((p) => p.w))
  const out = ['', '', '']
  for (const p of now.value.particles) {
    const k = p.w > 0.3 * top ? 2 : p.w > 0.01 * top ? 1 : 0
    out[k] += `M${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}l${(9 * Math.cos(p.psi)).toFixed(1)} ${(-9 * Math.sin(p.psi)).toFixed(1)}`
  }
  return out
})
const values = computed(() => [
  ['Effective number of particles', format(now.value.effective, 0)],
  ['Error of the average', `${format(100 * Math.hypot(mean.value.x - truth.value.x, mean.value.y - truth.value.y), 0)} cm, ${format(Math.abs(wrap(mean.value.psi - truth.value.psi)) / DEG, 0)}°`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="step" label="Steps of 25 cm" :text="String(step)" :min="0" :max="MOVES.length" :step="1" />
      <label class="choice">Particles
        <select v-model="count"><option v-for="n in ['100', '300', '1000', '3000']" :key="n" :value="n">{{ n }}</option></select>
      </label>
      <label class="choice">Start
        <select v-model="start"><option value="anywhere">Unknown</option><option value="known">Known roughly</option></select>
      </label>
      <div><button type="button" @click="seed++">New random particles</button></div>
    </template>
    <svg :viewBox="`-4 -4 ${WIDTH + 8} ${HEIGHT + 8}`" role="img" aria-label="Map of a room with a car and the particles that stand for its possible poses">
      <path class="line ink" :d="ROOM.map(([x0, y0, x1, y1]) => `M${X(x0)} ${Y(y0)}L${X(x1)} ${Y(y1)}`).join('')" />
      <path v-for="(d, k) in groups" :key="k" class="line red" style="stroke-width: 1.5" :stroke-opacity="[0.2, 0.5, 1][k]" :d="d" />
      <TopCar :transform="`translate(${X(truth.x)} ${Y(truth.y)}) scale(${S} ${-S}) rotate(${truth.psi / DEG})`" />
      <circle class="line green" :cx="X(mean.x)" :cy="Y(mean.y)" r="9" />
    </svg>
    <template #caption>Each red stroke is one particle and points in its heading. Strong strokes have a high weight. Green ring: the weighted average. The filter does not know the true pose, which is drawn as the car.</template>
  </Demo>
</template>
