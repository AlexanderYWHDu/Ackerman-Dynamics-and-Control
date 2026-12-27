<script setup>
import { computed, ref } from 'vue'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const RATE = 10 // 1/s
const TIME = 1.2
const dt = ref(0.06)
const factor = computed(() => 1 - RATE * dt.value)
const exact = Array.from({ length: 121 }, (_, i) => [(TIME * i) / 120, Math.exp((-RATE * TIME * i) / 120)])
const euler = computed(() => Array.from({ length: Math.floor(TIME / dt.value + 1e-9) + 1 }, (_, k) => [k * dt.value, factor.value ** k]))
const verdict = computed(() => {
  const a = factor.value
  if (a > 1e-9) return 'Decays, as it should'
  if (Math.abs(a) < 1e-9) return 'Jumps to zero in one step'
  if (a > -1 + 1e-9) return 'Decays, but with false oscillation'
  return a > -1 - 1e-9 ? 'Oscillates forever' : 'Grows: numerically unstable'
})
</script>

<template>
  <Demo :values="[['Factor per step, 1 − aΔt', format(factor, 2)], ['Forward Euler', verdict]]">
    <template #controls>
      <Slider v-model="dt" label="Step Δt" :text="`${Math.round(1000 * dt)} ms`" :min="0.01" :max="0.24" :step="0.01" />
    </template>
    <Plot :width="480" :height="290" :x="[0, TIME]" :y="[-1.6, 1.6]" x-label="Time (s)" y-label="State x" label="Exact solution and forward Euler solution" v-slot="{ X, Y, trace }">
      <path class="line ink" :d="trace(exact)" />
      <path class="line red thin" :d="trace(euler)" />
      <circle v-for="([t, x], i) in euler" :key="i" class="fill-red" :cx="X(t)" :cy="Y(x)" r="4" />
    </Plot>
    <template #caption>Black: the exact solution of ẋ = −10x. Red: forward Euler. Increase the step past 100 ms, then past 200 ms.</template>
  </Demo>
</template>
