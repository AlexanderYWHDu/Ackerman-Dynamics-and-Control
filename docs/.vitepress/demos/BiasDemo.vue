<script setup>
import { computed, ref } from 'vue'
import { biasRun } from '../sim/estimation.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format, pathThrough } from './geometry.js'

const bias = ref(1)
const from = ref(15)
const rest = ref(0)
const run = computed(() => biasRun({ bias: bias.value * DEG, from: from.value > 40 ? Infinity : from.value, rest: rest.value }).filter((_, i) => i % 2 === 0))
const heading = computed(() => run.value.map((p) => [p.t, (p.x[0] - p.truth) / DEG, Math.sqrt(p.P[0][0]) / DEG]))
const estimate = computed(() => run.value.map((p) => [p.t, p.x[1] / DEG, Math.sqrt(p.P[1][1]) / DEG]))
const band = (points, X, Y) => `${pathThrough([...points.map(([t, m, s]) => [X(t), Y(m + 2 * s)]), ...[...points].reverse().map(([t, m, s]) => [X(t), Y(m - 2 * s)])])}Z`
const values = computed(() => [
  ['Heading error at the end', `${format(heading.value.at(-1)[1], 1)}°`],
  ['Estimated bias', `${format(estimate.value.at(-1)[1], 2)} ± ${format(2 * estimate.value.at(-1)[2], 2)} °/s`]
])
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="bias" label="True bias" :text="`${format(bias, 1)} °/s`" :min="-2" :max="2" :step="0.1" />
      <Slider v-model="from" label="Heading measured from" :text="from > 40 ? 'never' : `${from} s`" :min="0" :max="41" :step="1" />
      <Slider v-model="rest" label="Standing still at the start" :text="`${rest} s`" :min="0" :max="10" :step="1" />
    </template>
    <Plot :x="[0, 40]" :y="[-45, 45]" x-label="time (s)" y-label="heading error (degrees)" label="Error of the estimated heading over time">
      <template #default="{ X, Y, trace }">
        <path class="band" :d="band(heading, X, Y)" />
        <path class="line green" :d="trace(heading)" />
      </template>
    </Plot>
    <Plot :x="[0, 40]" :y="[-4, 4]" x-label="time (s)" y-label="bias (°/s)" label="Estimated gyro bias over time">
      <template #default="{ X, Y, trace }">
        <path class="band" :d="band(estimate, X, Y)" />
        <line class="line red dashed" :x1="X(0)" :x2="X(40)" :y1="Y(bias)" :y2="Y(bias)" />
        <path class="line green" :d="trace(estimate)" />
      </template>
    </Plot>
    <template #caption>Green: the filter, with a band of two standard deviations. The ± also stands for two. Red: the true bias. The gyro noise is 0.23°/√s. A heading measurement comes once per second and has an error of about 2°.</template>
  </Demo>
</template>

<style scoped>
.band { fill: var(--map-path); fill-opacity: 0.18; }
</style>
