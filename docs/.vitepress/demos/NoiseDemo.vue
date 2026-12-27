<script setup>
import { computed, ref } from 'vue'
import { gaussian, randomSource } from '../sim/estimation.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const TRUE = 2
const sigma = ref(5)
const n = ref(10)
const seed = ref(1)
const readings = computed(() => { const { normal } = randomSource(seed.value); return Array.from({ length: n.value }, () => TRUE + (sigma.value / 100) * normal()) })
const mean = computed(() => readings.value.reduce((s, v) => s + v, 0) / n.value)
const spread = computed(() => sigma.value / 100 / Math.sqrt(n.value))
const curve = (s) => Array.from({ length: 241 }, (_, i) => { const x = 1.7 + (0.6 * i) / 240; return [x, gaussian(x, TRUE, s * s) / gaussian(0, 0, s * s)] })
const cm = (v) => `${format(100 * v, 1)} cm`
const values = computed(() => [
  ['Average', `${format(mean.value, 3)} m`], ['Error of the average', cm(mean.value - TRUE)], ['Typical error of the average', cm(spread.value)]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="sigma" label="Noise of the sensor σ" :text="`${sigma} cm`" :min="1" :max="10" :step="1" />
      <Slider v-model="n" label="Number of readings" :text="String(n)" :min="1" :max="100" :step="1" />
      <div><button type="button" @click="seed++">Measure again</button></div>
    </template>
    <Plot :x="[1.7, 2.3]" :y="[-0.25, 1.15]" x-label="distance (m)" label="Readings of a distance of 2 m, with the bell curves of one reading and of the average" :width="560" :height="250">
      <template #default="{ X, Y, trace }">
        <path class="line muted" :d="trace(curve(sigma / 100))" />
        <path class="line green" :d="trace(curve(spread))" />
        <circle v-for="(v, i) in readings" :key="i" class="reading" :cx="X(v)" :cy="Y(-0.12)" r="4" />
        <line class="line red" :x1="X(mean)" :x2="X(mean)" :y1="Y(-0.25)" :y2="Y(0.02)" />
      </template>
    </Plot>
    <template #caption>Dots: the readings. Red: their average. Gray curve: how one reading is distributed. Green curve: how the average is distributed. Both are drawn with the same height.</template>
  </Demo>
</template>

<style scoped>
.reading { fill: var(--map-wall); fill-opacity: 0.45; }
</style>
