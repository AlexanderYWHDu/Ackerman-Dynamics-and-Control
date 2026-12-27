<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE, moveArc } from '../sim/bicycle.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const R = EXAMPLE.L / Math.tan(EXAMPLE.maxSteer)
const degrees = ref(30)
const steps = computed(() => Math.floor(270 / degrees.value))
function drive(method, turn, n) {
  const poses = [{ x: 0, y: 0, psi: 0 }]
  for (let i = 0; i < n; i++) poses.push(moveArc(poses[i], R * turn * DEG, turn * DEG, method))
  return poses.map((p) => [p.x, p.y])
}
const total = computed(() => steps.value * degrees.value)
const exact = computed(() => drive('exact', total.value / 180, 180))
const euler = computed(() => drive('euler', degrees.value, steps.value))
const midpoint = computed(() => drive('midpoint', degrees.value, steps.value))
const error = (points) => {
  const [p, q] = [points.at(-1), exact.value.at(-1)]
  return `${format(100 * Math.hypot(p[0] - q[0], p[1] - q[1]))} cm`
}
const values = computed(() => [
  ['Time per step at 1 m/s', `${Math.round(1000 * R * degrees.value * DEG)} ms`],
  ['Final error, forward Euler', error(euler.value)],
  ['Final error, midpoint', error(midpoint.value)]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="degrees" label="Heading change per step Δψ" :text="`${degrees}°`" :min="2" :max="60" :step="1" />
    </template>
    <Plot equal :width="480" :height="380" :x="[-0.75, 0.75]" :y="[-0.15, 1.25]" x-label="x (m)" y-label="y (m)" label="One turn of the car, computed exactly and with two approximations" v-slot="{ X, Y, trace }">
      <path class="line ink" :d="trace(exact)" />
      <path class="line red thin" :d="trace(euler)" />
      <path class="line green thin" :d="trace(midpoint)" />
      <circle v-for="([x, y], i) in euler" :key="`e${i}`" class="fill-red" :cx="X(x)" :cy="Y(y)" r="3" />
      <circle v-for="([x, y], i) in midpoint" :key="`m${i}`" class="fill-green" :cx="X(x)" :cy="Y(y)" r="3" />
      <circle class="fill-ink" :cx="X(0)" :cy="Y(0)" r="5" />
    </Plot>
    <template #caption>A left turn at full steering, starting at the black dot. Black: exact. Red: forward Euler. Green: midpoint rule.</template>
  </Demo>
</template>
