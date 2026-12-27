<script setup>
import { computed, ref } from 'vue'
import { locate } from '../sim/estimation.js'
import { solve } from '../sim/matrix.js'
import Demo from './Demo.vue'
import DragPoint from './DragPoint.vue'
import Ellipse from './Ellipse.vue'
import Label from './Label.vue'
import Slider from './Slider.vue'
import { format, pathThrough } from './geometry.js'

const S = 85
const [WIDTH, HEIGHT] = [510, 340]
const X = (x) => S * x
const Y = (y) => HEIGHT - S * y
const back = ([px, py]) => [px / S, (HEIGHT - py) / S]
const TRUE = [3.6, 1.6]
const ERRORS = [0.06, -0.05, 0.05]
const beacons = ref([[0.5, 0.5], [5.4, 0.8], [3, 3.6]])
const guess = ref([1, 3])
const step = ref(8)
const distances = computed(() => beacons.value.map(([x, y], i) => Math.hypot(x - TRUE[0], y - TRUE[1]) + ERRORS[i]))
const path = computed(() => locate(beacons.value, distances.value, guess.value))
const shown = computed(() => path.value.slice(0, step.value + 1))
const here = computed(() => shown.value.at(-1))
const cost = (p) => beacons.value.reduce((s, [x, y], i) => s + (Math.hypot(x - p[0], y - p[1]) - distances.value[i]) ** 2, 0)
/** Covariance of the position for a noise of 5 cm in every distance */
const cov = computed(() => {
  const [x, y] = here.value
  const J = beacons.value.map(([bx, by]) => { const r = Math.hypot(x - bx, y - by) || 1; return [(x - bx) / r, (y - by) / r] })
  const H = [0, 1].map((i) => [0, 1].map((j) => J.reduce((s, row) => s + row[i] * row[j], i === j ? 1e-4 : 0)))
  return solve(H, [[0.0025, 0], [0, 0.0025]])
})
const values = computed(() => [
  ['Step', String(shown.value.length - 1)], ['Position', `${format(here.value[0], 2)}, ${format(here.value[1], 2)} m`], ['Sum of squares', `${format(cost(here.value), 4)} m²`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls><Slider v-model="step" label="Steps" :text="String(step)" :min="0" :max="8" :step="1" /></template>
    <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="group" aria-label="Three beacons with circles for the measured distances, and the steps from the first guess to the position">
      <rect class="field" x="1" y="1" :width="WIDTH - 2" :height="HEIGHT - 2" />
      <circle v-for="([x, y], i) in beacons" :key="i" class="line muted thin" :cx="X(x)" :cy="Y(y)" :r="S * distances[i]" />
      <path class="line green" :d="pathThrough(shown.map(([x, y]) => [X(x), Y(y)]))" />
      <circle v-for="([x, y], i) in shown" :key="`s${i}`" class="fill-green" :cx="X(x)" :cy="Y(y)" r="4" />
      <Ellipse :X="X" :Y="Y" :at="here" :cov="cov" color="red" />
      <DragPoint v-for="(b, i) in beacons" :key="`b${i}`" :model-value="b" :X="X" :Y="Y" :back="back" :range="[[0.1, 5.9], [0.1, 3.9]]" :name="`Beacon ${i + 1}`" @update:model-value="(v) => { beacons = beacons.map((q, k) => (k === i ? v : q)) }" />
      <DragPoint v-model="guess" :X="X" :Y="Y" :back="back" :range="[[0.1, 5.9], [0.1, 3.9]]" name="First guess" color="green" />
      <Label :x="X(guess[0])" :y="Y(guess[1]) + (guess[1] < 0.5 ? -14 : 24)" text="guess" color="green" />
    </svg>
    <template #caption>Drag the three beacons and the first guess. Circles: the measured distances. Green: the steps. Red: the uncertainty of the position if each distance has an error of 5 cm, for two standard deviations.</template>
  </Demo>
</template>

<style scoped>
.field { fill: none; stroke: var(--vp-c-divider); }
</style>
