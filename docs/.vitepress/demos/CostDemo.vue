<script setup>
import { computed, ref } from 'vue'
import { lqr, scalarCost } from '../sim/control.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const STEPS = 8
const gain = ref(0.3)
const price = ref(1)
const best = computed(() => lqr([[1]], [1], [1], price.value).K[0])
const curve = computed(() => Array.from({ length: 193 }, (_, i) => 0.04 + i * 0.01).map((K) => [K, scalarCost(K, 1, price.value)]))
const top = computed(() => 3 * scalarCost(best.value, 1, price.value))
const states = computed(() => Array.from({ length: STEPS + 1 }, (_, k) => [k, (1 - gain.value) ** k]))
const values = computed(() => [
  ['Cost J with this gain', format(scalarCost(gain.value, 1, price.value), 2)],
  ['Lowest possible cost', format(scalarCost(best.value, 1, price.value), 2)],
  ['Best gain', format(best.value, 2)]
])
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="gain" label="Gain K" :text="format(gain, 2)" :min="0.05" :max="1.8" :step="0.01" />
      <Slider v-model="price" label="Price of control R" :text="format(price)" :min="0.1" :max="10" :step="0.1" />
    </template>
    <Plot :x="[0, 2]" :y="[0, top]" x-label="Gain K" y-label="Cost J" label="Cost as a function of the gain" v-slot="{ X, Y, trace }">
      <path class="line ink" :d="trace(curve)" />
      <circle class="fill-green" :cx="X(best)" :cy="Y(scalarCost(best, 1, price))" r="6" />
      <circle class="fill-red" :cx="X(gain)" :cy="Y(Math.min(top, scalarCost(gain, 1, price)))" r="6" />
    </Plot>
    <Plot :x="[0, STEPS]" :y="[-1, 1]" x-label="Step k" y-label="State x" label="State over time with this gain" v-slot="{ X, Y, trace }">
      <path class="line red thin" :d="trace(states)" />
      <circle v-for="[k, x] in states" :key="k" class="fill-red" :cx="X(k)" :cy="Y(x)" r="4" />
    </Plot>
    <template #caption>Red: your gain. Green: the gain with the lowest cost. The error has the price Q = 1. If the red point sits at the top edge, the cost is higher than the plot shows.</template>
  </Demo>
</template>
