<script setup>
import { computed, ref } from 'vue'
import { derivative, quintic } from '../sim/planning.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const T = ref(1)
const change = ref(0.4)
const drift = ref(0)
const c = computed(() => quintic([0, drift.value, 0], [change.value, 0, 0], T.value))
const curve = (k) => Array.from({ length: 101 }, (_, i) => [(T.value * i) / 100, derivative(c.value, k, (T.value * i) / 100)])
const rest = (points) => [...points, [3, points.at(-1)[1]]]
const peak = (points) => Math.max(...points.map(([, v]) => Math.abs(v)))
const values = computed(() => [
  ['Largest speed to the side', `${format(peak(curve(1)), 2)} m/s`],
  ['Largest acceleration to the side', `${format(peak(curve(2)), 1)} m/s²`]
])
</script>

<template>
  <Demo :panels="3" :values="values">
    <template #controls>
      <Slider v-model="T" label="Duration T" :text="`${format(T)} s`" :min="0.5" :max="3" :step="0.1" />
      <Slider v-model="change" label="New offset" :text="`${format(change, 2)} m`" :min="-0.5" :max="0.5" :step="0.05" />
      <Slider v-model="drift" label="Side speed at start" :text="`${format(drift, 1)} m/s`" :min="-0.5" :max="0.5" :step="0.1" />
    </template>
    <Plot v-for="[k, name, range] in [[0, 'offset (m)', [-0.6, 0.6]], [1, 'speed (m/s)', [-2.5, 2.5]], [2, 'acceleration (m/s²)', [-16, 16]]]" :key="k" :x="[0, 3]" :y="range" x-label="time (s)" :y-label="name" :label="`${name} over time`" :width="250" :height="220">
      <template #default="{ trace }"><path :class="['line', ['green', 'ink', 'red'][k]]" :d="trace(rest(curve(k)))" /></template>
    </Plot>
    <template #caption>The offset, its speed and its acceleration during one change of lane. All three connect to the time before and after without a jump.</template>
  </Demo>
</template>
