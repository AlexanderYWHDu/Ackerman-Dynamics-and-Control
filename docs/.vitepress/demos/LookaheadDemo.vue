<script setup>
import { computed, ref } from 'vue'
import { cubicRoots, follow, pathFromCurvature } from '../sim/control.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const LENGTH = 8
const path = pathFromCurvature([[LENGTH + 4, 0]], 0.01)
const lookahead = ref(0.6)
const speed = ref(2)
const lag = ref(0.15)
const travel = computed(() => speed.value * lag.value)
const roots = computed(() => {
  const l = lookahead.value
  if (travel.value < 1e-6) return [{ re: -1 / l, im: 1 / l }, { re: -1 / l, im: -1 / l }]
  return cubicRoots(travel.value, 1, 2 / l, 2 / (l * l))
})
const run = computed(() => follow(path, { y: 0.2 }, { method: 'pp', v: speed.value, lookahead: lookahead.value, tau: lag.value }, (1.3 * LENGTH) / speed.value, 0.01 / speed.value))
const values = computed(() => {
  const pair = roots.value.find((e) => e.im > 0)
  const ratio = travel.value > 1e-6 ? lookahead.value / travel.value : Infinity
  return [
    ['Distance driven during the lag, vτ', `${format(travel.value, 2)} m`],
    ['Lookahead / vτ', Number.isFinite(ratio) ? format(ratio) : 'no lag'],
    ['Damping ratio', pair ? format(-pair.re / Math.hypot(pair.re, pair.im), 2) : 'no oscillation'],
    ['On a straight path', ratio > 1 + 1e-9 ? 'Stable' : ratio < 1 - 1e-9 ? 'Unstable' : 'At the limit']
  ]
})
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="lookahead" label="Lookahead distance" :text="`${format(lookahead, 2)} m`" :min="0.25" :max="1.5" :step="0.05" />
      <Slider v-model="speed" label="Speed v" :text="`${format(speed)} m/s`" :min="0.5" :max="5" :step="0.1" />
      <Slider v-model="lag" label="Steering lag τ" :text="`${format(lag, 2)} s`" :min="0" :max="0.3" :step="0.01" />
    </template>
    <Plot :x="[0, LENGTH]" :y="[-0.35, 0.35]" x-label="Distance along the path (m)" y-label="Offset y (m)" label="Offset of the car from a straight path" v-slot="{ trace }">
      <path class="line green" :d="trace(run.map((p) => [p.x, p.y]))" />
    </Plot>
    <Plot :x="[-8, 2]" :y="[-6, 6]" x-label="Real part (1/m)" y-label="Eigenvalues" label="Eigenvalues of the car with Pure Pursuit" v-slot="{ X, Y, y }">
      <rect class="stable" :x="X(-8)" :y="Y(y[1])" :width="X(0) - X(-8)" :height="Y(y[0]) - Y(y[1])" />
      <g v-for="(e, i) in roots" :key="i" class="line red"><path :d="`M${X(e.re) - 6} ${Y(e.im) - 6}l12 12m0 -12l-12 12`" /></g>
    </Plot>
    <template #caption>
      The car starts 20 cm left of a straight path. Left: a simulation with the kinematic model and a steering limit of 30°. Right: the eigenvalues of the linear equation. A real eigenvalue far to the left can lie outside the plot.
    </template>
  </Demo>
</template>

<style scoped>
.stable { fill: var(--map-path); opacity: 0.12; }
</style>
