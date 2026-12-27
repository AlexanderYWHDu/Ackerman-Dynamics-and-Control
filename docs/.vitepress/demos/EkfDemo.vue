<script setup>
import { computed, ref } from 'vue'
import { ekfRun } from '../sim/estimation.js'
import Demo from './Demo.vue'
import Ellipse from './Ellipse.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { DEG, format, pathThrough } from './geometry.js'

const S = 90
const [WIDTH, HEIGHT] = [540, 360]
const X = (x) => S * x
const Y = (y) => HEIGHT - S * y
const MARKS = [[3, 2.1], [0.6, 3.5], [5.4, 0.5]]
const count = ref('1')
const time = ref(8)
const sensor = ref(5)
const seed = ref(4)
const STEER = Math.atan(0.3 / 1.3)
const run = computed(() => ekfRun({
  L: 0.3, start: [3, 0.7, 0], input: () => [1, STEER], noise: [0.5, 0.12], sensor: [sensor.value / 100, 0.03],
  visible: () => MARKS.slice(0, Number(count.value)), time: 8, seed: seed.value
}))
const index = computed(() => Math.round(time.value / 0.05))
const now = computed(() => run.value[index.value])
const line = (key) => pathThrough(run.value.slice(0, index.value + 1).filter((_, i) => i % 2 === 0 || i === index.value).map((p) => [X(p[key][0]), Y(p[key][1])]))
const cov = (P) => [[P[0][0], P[0][1]], [P[1][0], P[1][1]]]
/** The last ellipse just before each measurement would fill the figure, so only every second is drawn */
const trail = computed(() => run.value.filter((_, i) => i > 0 && i % 20 === 0 && i < index.value))
const error = (key) => `${format(100 * Math.hypot(now.value[key][0] - now.value.truth[0], now.value[key][1] - now.value.truth[1]), 0)} cm`
const values = computed(() => [
  ['Error of the filter', error('x')], ['Error without landmarks', error('blind')],
  ['σ of the filter', `${format(100 * Math.sqrt(now.value.P[0][0] + now.value.P[1][1]), 0)} cm`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="time" label="Time" :text="`${format(time, 1)} s`" :min="0" :max="8" :step="0.1" />
      <label class="choice">Landmarks
        <select v-model="count"><option value="0">None</option><option value="1">One</option><option value="2">Two</option><option value="3">Three</option></select>
      </label>
      <Slider v-model="sensor" label="σ of the range" :text="`${sensor} cm`" :min="1" :max="50" :step="1" />
      <div><button type="button" @click="seed++">New random errors</button></div>
    </template>
    <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="img" aria-label="A car driving a circle, its estimated path with uncertainty ellipses, and landmarks">
      <rect class="field" x="1" y="1" :width="WIDTH - 2" :height="HEIGHT - 2" />
      <path v-if="now.seen.length" class="line muted thin" :d="now.seen.map(([x, y]) => `M${X(now.truth[0])} ${Y(now.truth[1])}L${X(x)} ${Y(y)}`).join('')" />
      <Ellipse v-for="p in trail" :key="p.t" :X="X" :Y="Y" :at="p.x" :cov="cov(p.P)" style="stroke-width: 1" />
      <path class="line muted dashed" :d="line('blind')" />
      <path class="line ink" :d="line('truth')" />
      <path class="line green" :d="line('x')" />
      <TopCar :transform="`translate(${X(now.truth[0])} ${Y(now.truth[1])}) scale(${S} ${-S}) rotate(${now.truth[2] / DEG})`" :steer="STEER" />
      <Ellipse :X="X" :Y="Y" :at="now.x" :cov="cov(now.P)" />
      <circle class="fill-green" :cx="X(now.x[0])" :cy="Y(now.x[1])" r="4" />
      <rect v-for="([x, y], i) in MARKS.slice(0, Number(count))" :key="i" class="fill-red" :x="X(x) - 6" :y="Y(y) - 6" width="12" height="12" />
    </svg>
    <template #caption>The car with its solid path: the truth. Green: the estimate, with ellipses for two standard deviations. Dashed: the path from speed and steering alone. Red squares: the landmarks, measured twice per second.</template>
  </Demo>
</template>

<style scoped>
.field { fill: none; stroke: var(--vp-c-divider); }
</style>
