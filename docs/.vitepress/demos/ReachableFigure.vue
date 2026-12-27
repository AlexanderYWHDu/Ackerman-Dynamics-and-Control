<script setup>
import { EXAMPLE } from '../sim/bicycle.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Plot from './Plot.vue'

const k = Math.tan(EXAMPLE.maxSteer) / EXAMPLE.L
</script>

<template>
  <Demo>
    <Plot :width="480" :height="270" :x="[-2, 2]" :y="[-4, 4]" x-label="Speed v (m/s)" y-label="Yaw rate ω (rad/s)" label="Combinations of speed and yaw rate that the car can drive" v-slot="{ X, Y, trace }">
      <path class="possible" :d="trace([[0, 0], [2, 2 * k], [2, -2 * k], [0, 0], [-2, 2 * k], [-2, -2 * k]])" />
      <path class="line green" :d="trace([[-2, -2 * k], [2, 2 * k]])" />
      <path class="line green" :d="trace([[-2, 2 * k], [2, -2 * k]])" />
      <circle class="fill-red" :cx="X(0)" :cy="Y(2)" r="5" />
      <Label :x="X(0)" :y="Y(2) - 12" text="turning on the spot" color="red" />
      <Label :x="X(1.35)" :y="Y(0) - 8" text="possible" color="green" />
    </Plot>
    <template #caption>The example car can only reach the shaded combinations. A robot with two independently driven wheels can also turn on the spot.</template>
  </Demo>
</template>

<style scoped>
.possible { fill: var(--map-path); opacity: 0.2; }
</style>
