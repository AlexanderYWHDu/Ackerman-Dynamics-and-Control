<script setup>
import { computed, ref } from 'vue'
import { fuse, gaussian } from '../sim/estimation.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const m1 = ref(5)
const s1 = ref(30)
const m2 = ref(5.4)
const s2 = ref(20)
const result = computed(() => fuse([m1.value, (s1.value / 100) ** 2], [m2.value, (s2.value / 100) ** 2]))
const curve = (m, v) => Array.from({ length: 301 }, (_, i) => { const x = 3.5 + (3 * i) / 300; return [x, gaussian(x, m, v)] })
const values = computed(() => [
  ['Gain K', format(result.value.gain, 2)], ['Combined estimate', `${format(result.value.mean, 2)} m`], ['σ of the combined estimate', `${format(100 * Math.sqrt(result.value.variance), 1)} cm`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="m1" label="Prediction" :text="`${format(m1, 2)} m`" :min="4.2" :max="5.8" :step="0.05" />
      <Slider v-model="s1" label="σ of the prediction" :text="`${s1} cm`" :min="10" :max="60" :step="1" />
      <Slider v-model="m2" label="Measurement" :text="`${format(m2, 2)} m`" :min="4.2" :max="5.8" :step="0.05" />
      <Slider v-model="s2" label="σ of the measurement" :text="`${s2} cm`" :min="10" :max="60" :step="1" />
    </template>
    <Plot :x="[3.5, 6.5]" :y="[0, 6]" x-label="position (m)" y-label="probability density (1/m)" label="Bell curves of the prediction, the measurement and their combination" :width="560" :height="280">
      <template #default="{ trace }">
        <path class="line muted" :d="trace(curve(m1, (s1 / 100) ** 2))" />
        <path class="line red" :d="trace(curve(m2, (s2 / 100) ** 2))" />
        <path class="line green" :d="trace(curve(result.mean, result.variance))" />
      </template>
    </Plot>
    <template #caption>Gray: the prediction. Red: the measurement. Green: both combined.</template>
  </Demo>
</template>
