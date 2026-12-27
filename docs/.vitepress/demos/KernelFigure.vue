<script setup>
import { KERNELS } from '../sim/mapping.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Plot from './Plot.vue'

// Pull of a residual e: its weight times e
const curve = (kernel) => Array.from({ length: 121 }, (_, i) => { const e = i / 10; return [e, KERNELS[kernel](e * e) * e] })
</script>

<template>
  <Demo>
    <Plot :x="[0, 12]" :y="[0, 6]" x-label="residual, in standard deviations" y-label="pull on the solution" label="Pull of a residual without a kernel, with the Huber kernel and with the Cauchy kernel" :width="500" :height="260">
      <template #default="{ X, Y, trace }">
        <path class="line red" :d="trace(curve('none'))" />
        <path class="line ink" :d="trace(curve('huber'))" />
        <path class="line green" :d="trace(curve('cauchy'))" />
        <Label :x="X(5.7)" :y="Y(5.2)" anchor="start" text="least squares" color="red" />
        <Label :x="X(8)" :y="Y(2.25)" text="Huber" />
        <Label :x="X(8)" :y="Y(0.8)" text="Cauchy" color="green" />
      </template>
    </Plot>
    <template #caption>How strongly one residual pulls on the solution, with the threshold c = 2.</template>
  </Demo>
</template>
