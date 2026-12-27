<script setup>
import { computed, ref } from 'vue'
import { randomSource } from '../sim/estimation.js'
import { multiply, transpose } from '../sim/matrix.js'
import Demo from './Demo.vue'
import Ellipse from './Ellipse.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const side = ref(3)
const heading = ref(1)
const s = ref(3)
const { normal } = randomSource(8)
const raw = Array.from({ length: 200 }, () => [normal(), normal()])
// Offset in cm and heading in degrees
const F = computed(() => [[1, 100 * s.value * DEG], [0, 1]])
const before = computed(() => [[side.value ** 2, 0], [0, heading.value ** 2]])
const after = computed(() => multiply(multiply(F.value, before.value), transpose(F.value)))
const points = computed(() => raw.map(([u, v]) => { const [y, psi] = [side.value * u, heading.value * v]; return [y, psi, y + F.value[0][1] * psi] }))
const values = computed(() => [
  ['σ of the offset before', `${format(side.value)} cm`], ['σ of the offset after', `${format(Math.sqrt(after.value[0][0]))} cm`],
  ['Correlation after', format(after.value[1][1] ? after.value[0][1] / Math.sqrt(after.value[0][0] * after.value[1][1]) : 0, 2)]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="side" label="σ of the offset" :text="`${format(side)} cm`" :min="0.5" :max="6" :step="0.5" />
      <Slider v-model="heading" label="σ of the heading" :text="`${format(heading, 1)}°`" :min="0" :max="2" :step="0.1" />
      <Slider v-model="s" label="Distance driven" :text="`${format(s, 1)} m`" :min="0" :max="6" :step="0.1" />
    </template>
    <Plot :x="[-30, 30]" :y="[-6, 6]" x-label="offset y (cm)" y-label="heading ψ (degrees)" label="Uncertainty of offset and heading before and after driving straight" :width="560" :height="320">
      <template #default="{ X, Y }">
        <circle v-for="([, psi, end], i) in points" :key="i" class="dot" :cx="X(end)" :cy="Y(psi)" r="2.5" />
        <Ellipse :X="X" :Y="Y" :at="[0, 0]" :cov="before" color="muted" />
        <Ellipse :X="X" :Y="Y" :at="[0, 0]" :cov="after" />
      </template>
    </Plot>
    <template #caption>Gray: the uncertainty at the start. Green: after driving. Dots: 200 cars that started with random errors.</template>
  </Demo>
</template>

<style scoped>
.dot { fill: var(--map-wall); fill-opacity: 0.4; }
</style>
