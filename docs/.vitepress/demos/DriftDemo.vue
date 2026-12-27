<script setup>
import { computed, ref } from 'vue'
import { driftRuns } from '../sim/estimation.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const bias = ref(0.5)
const noise = ref(0.3)
const time = ref(10)
const shape = ref('straight')
const V = 2
const RUNS = 60
const rate = computed(() => (shape.value === 'straight' ? () => 0 : () => (2 * Math.PI) / 20))
const runs = computed(() => driftRuns({ v: V, rate: rate.value, bias: bias.value * DEG, noise: noise.value * DEG, time: time.value, runs: RUNS }))
const truth = computed(() => driftRuns({ v: V, rate: rate.value, bias: 0, noise: 0, time: time.value, runs: 1 })[0])
const ends = computed(() => runs.value.map((r) => r.at(-1)))
const line = (path) => path.filter((_, i) => i % 2 === 0 || i === path.length - 1).map((p) => [p.x, p.y])
const errors = computed(() => ends.value.map((p) => Math.hypot(p.x - truth.value.at(-1).x, p.y - truth.value.at(-1).y)))
const values = computed(() => [
  ['Distance driven', `${format(V * time.value, 0)} m`],
  ['Typical position error', `${format(Math.sqrt(errors.value.reduce((s, e) => s + e * e, 0) / RUNS), 2)} m`],
  ...(shape.value === 'straight' ? [['From the bias: ½ v b t²', `${format((V * bias.value * DEG * time.value ** 2) / 2, 2)} m`], ['From the noise: N v √(t³/3)', `${format(noise.value * DEG * V * Math.sqrt(time.value ** 3 / 3), 2)} m`]] : [])
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="bias" label="Gyro bias" :text="`${format(bias, 1)} °/s`" :min="-1" :max="1" :step="0.1" />
      <Slider v-model="noise" label="Gyro noise" :text="`${format(noise, 1)} °/√s`" :min="0" :max="2" :step="0.1" />
      <Slider v-model="time" label="Time" :text="`${time} s`" :min="1" :max="20" :step="1" />
      <label class="choice">Drive
        <select v-model="shape"><option value="straight">Straight</option><option value="circle">Circle</option></select>
      </label>
    </template>
    <Plot :x="shape === 'straight' ? [0, 40] : [-9, 9]" :y="shape === 'straight' ? [-9, 9] : [-1.5, 14.5]" x-label="x (m)" y-label="y (m)" label="True path and 60 paths computed from a gyro with errors" equal :width="560" :height="330">
      <template #default="{ X, Y, trace }">
        <path v-for="(r, i) in runs.slice(0, 20)" :key="i" class="line red" style="stroke-width: 1" stroke-opacity="0.4" :d="trace(line(r))" />
        <path class="line green" :d="trace(line(truth))" />
        <circle v-for="(p, i) in ends" :key="`e${i}`" class="fill-red" :cx="X(p.x)" :cy="Y(p.y)" r="2.5" />
        <circle class="fill-green" :cx="X(truth.at(-1).x)" :cy="Y(truth.at(-1).y)" r="5" />
      </template>
    </Plot>
    <template #caption>Green: the true path at 2 m/s. Red dots: where 60 cars believe to be at the end, each with its own random noise but the same bias. Red lines: the first 20 of these paths.</template>
  </Demo>
</template>
