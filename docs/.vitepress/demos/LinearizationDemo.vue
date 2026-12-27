<script setup>
import { computed, ref } from 'vue'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const center = ref(0)
const angle = ref(20)
const f = (deg) => Math.tan(deg * DEG)
const slope = computed(() => 1 / Math.cos(center.value * DEG) ** 2)
const tangent = (deg) => f(center.value) + slope.value * (deg - center.value) * DEG
const curve = Array.from({ length: 111 }, (_, i) => [i - 55, f(i - 55)])
const error = computed(() => tangent(angle.value) - f(angle.value))
const values = computed(() => [
  ['tan δ', format(f(angle.value), 3)],
  ['Tangent line', format(tangent(angle.value), 3)],
  ['Error', format(error.value, 3)]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="center" label="Operating point" :text="`${format(center, 0)}°`" :min="-40" :max="40" :step="1" />
      <Slider v-model="angle" label="Steering angle δ" :text="`${format(angle, 0)}°`" :min="-50" :max="50" :step="1" />
    </template>
    <Plot :width="480" :height="290" :x="[-55, 55]" :y="[-1.3, 1.3]" x-label="Steering angle δ (degrees)" y-label="tan δ" label="The function tan δ and its tangent line" v-slot="{ X, Y, trace }">
      <path class="line ink" :d="trace(curve)" />
      <path class="line green dashed" :d="trace([[-80, tangent(-80)], [80, tangent(80)]])" />
      <path class="line red" style="stroke-width: 4" :d="trace([[angle, f(angle)], [angle, tangent(angle)]])" />
      <circle class="fill-green" :cx="X(center)" :cy="Y(f(center))" r="5.5" />
      <circle class="fill-red" :cx="X(angle)" :cy="Y(f(angle))" r="4.5" />
    </Plot>
    <template #caption>Black: tan δ. Green: the tangent at the operating point. Red: the error that linearization makes at the chosen angle.</template>
  </Demo>
</template>
