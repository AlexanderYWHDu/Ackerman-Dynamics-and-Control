<script setup>
import { computed, ref } from 'vue'
import { follow, pathFromCurvature } from '../sim/control.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

// A 90° left turn of radius 1 m. The curvature rises over 1 m, stays, and falls over 1 m.
const START = 1.5
const HOLD = Math.PI / 2 - 1
const path = pathFromCurvature([[START, 0], [1, 1], [HOLD, 1], [1, 0], [4, 0]])
const END = START + 2 + HOLD + 1.2
const lookahead = ref(0.9)
const run = computed(() => follow(path, {}, { method: 'pp', v: 1, lookahead: lookahead.value, tau: 0 }, END).map((p) => ({ ...p, s: path[p.rearIdx].s, inside: -100 * p.eRear })))
const formula = computed(() => (100 * lookahead.value ** 3) / 6)
const predicted = computed(() => {
  const h = formula.value
  const [a, b, c, d] = [START, START + 1, START + 1 + HOLD, START + 2 + HOLD]
  return [[0, 0], [a, 0], [a, h], [b, h], [b, 0], [c, 0], [c, -h], [d, -h], [d, 0], [END, 0]]
})
const values = computed(() => [
  ['Largest offset to the inside', `${format(Math.max(...run.value.map((p) => p.inside)))} cm`],
  ['Formula', `${format(formula.value)} cm`]
])
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="lookahead" label="Lookahead distance" :text="`${format(lookahead, 2)} m`" :min="0.3" :max="1.5" :step="0.05" />
    </template>
    <Plot equal :x="[0.6, 4]" :y="[-0.3, 2.6]" x-label="x (m)" y-label="Seen from above, y (m)" label="Path of a corner and the trail of the car" v-slot="{ trace }">
      <path class="line muted dashed" :d="trace(path.map((p) => [p.x, p.y]))" />
      <path class="line green" :d="trace(run.map((p) => [p.x, p.y]))" />
    </Plot>
    <Plot :x="[0, END]" :y="[-30, 30]" x-label="Distance along the path (m)" y-label="Offset to the inside (cm)" label="Offset of the car in the corner" v-slot="{ X, Y, trace }">
      <path class="line muted dashed" :d="trace(predicted)" />
      <path class="line green" :d="trace(run.map((p) => [p.s, p.inside]))" />
      <Label :x="X(START + 0.5)" :y="Y(-25)" text="curve begins" color="muted" />
      <Label :x="X(START + 1.5 + HOLD)" :y="Y(25)" text="curve ends" color="muted" />
    </Plot>
    <template #caption>Dashed, left: the path. Green: the rear axle of the car. Dashed, right: the offset that the formula predicts while the curvature rises and falls.</template>
  </Demo>
</template>
