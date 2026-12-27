<script setup>
import { computed, ref } from 'vue'
import { randomSource } from '../sim/estimation.js'
import Demo from './Demo.vue'
import Ellipse from './Ellipse.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const sx = ref(0.8)
const sy = ref(0.5)
const rho = ref(0.6)
const { normal } = randomSource(10)
const raw = Array.from({ length: 300 }, () => [normal(), normal()])
const points = computed(() => raw.map(([u, v]) => [sx.value * u, sy.value * (rho.value * u + Math.sqrt(1 - rho.value ** 2) * v)]))
const cov = computed(() => { const c = rho.value * sx.value * sy.value; return [[sx.value ** 2, c], [c, sy.value ** 2]] })
const values = computed(() => [['Variance of x', format(cov.value[0][0], 2)], ['Variance of y', format(cov.value[1][1], 2)], ['Covariance', format(cov.value[0][1], 2)]])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="sx" label="σ of x" :text="`${format(sx, 2)} m`" :min="0.1" :max="1.2" :step="0.05" />
      <Slider v-model="sy" label="σ of y" :text="`${format(sy, 2)} m`" :min="0.1" :max="1.2" :step="0.05" />
      <Slider v-model="rho" label="Correlation" :text="format(rho, 2)" :min="-0.95" :max="0.95" :step="0.05" />
    </template>
    <Plot :x="[-3, 3]" :y="[-2.2, 2.2]" x-label="error in x (m)" y-label="error in y (m)" label="Cloud of position errors with its ellipse" equal :width="500" :height="380">
      <template #default="{ X, Y }">
        <circle v-for="([x, y], i) in points" :key="i" class="dot" :cx="X(x)" :cy="Y(y)" r="2.5" />
        <Ellipse :X="X" :Y="Y" :at="[0, 0]" :cov="cov" />
      </template>
    </Plot>
    <template #caption>300 possible position errors, and the ellipse for two standard deviations. About 86% of the dots are inside.</template>
  </Demo>
</template>

<style scoped>
.dot { fill: var(--map-wall); fill-opacity: 0.4; }
</style>
