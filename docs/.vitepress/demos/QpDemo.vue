<script setup>
import { computed, ref } from 'vue'
import { eigenvalues } from '../sim/linear.js'
import { boundedMinimum, condensed, discretize, lqr, simpleModel } from '../sim/control.js'
import { times } from '../sim/matrix.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

// The two-step example of docs/control/mpc.md: 17 cm right of the path, heading 18° towards it, 2 m/s, steps of 0.1 s.
const START = [-0.17, 18 * DEG]
const { A: Ac, B: Bc } = simpleModel(0.3, 2)
const { A, B: [b] } = discretize(Ac, [Bc], 0.1)
const q = [400, 0]
const r = 1 / (10 * DEG) ** 2
const { P } = lqr(A, b, q, r)
const { H, M } = condensed(A, b, q, r, P, 2)
const g = times(M, START)
const free = boundedMinimum(H, g).map((u) => u / DEG)

const limit = ref(5)
const clipped = computed(() => free.map((u) => Math.max(-limit.value, Math.min(limit.value, u))))
const best = computed(() => boundedMinimum(H, g, limit.value * DEG).map((u) => u / DEG))
/** Cost above the unlimited minimum, for inputs in degrees. */
const excess = (u) => { const d = u.map((v, i) => (v - free[i]) * DEG); return (H[0][0] * d[0] ** 2 + 2 * H[0][1] * d[0] * d[1] + H[1][1] * d[1] ** 2) / 2 }

// Contours are ellipses around the unlimited minimum, along the eigenvectors of H
const [big, small] = eigenvalues(H).map((e) => e.re)
const angle = Math.atan2(big - H[0][0], H[0][1])
const contour = (level) => Array.from({ length: 73 }, (_, i) => {
  const t = (i * 5 * Math.PI) / 180
  const [p, s] = [Math.sqrt((2 * level) / big) * Math.cos(t), Math.sqrt((2 * level) / small) * Math.sin(t)]
  return [free[0] + (p * Math.cos(angle) - s * Math.sin(angle)) / DEG, free[1] + (p * Math.sin(angle) + s * Math.cos(angle)) / DEG]
})
const pair = (u) => `${format(u[0])}°, ${format(u[1])}°`
const active = computed(() => Math.abs(free[1]) > limit.value)
const values = computed(() => [
  ['Without a limit', pair(free)],
  ['Clipped', `${pair(clipped.value)} (extra cost ${format(excess(clipped.value), 2)})`],
  ['Best within the limit', `${pair(best.value)} (extra cost ${format(excess(best.value), 2)})`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="limit" label="Steering limit" :text="`±${format(limit)}°`" :min="2" :max="10" :step="0.5" />
    </template>
    <Plot equal :width="480" :height="380" :x="[-11, 11]" :y="[-12, 11]" x-label="First steering angle δ₀ (°)" y-label="Second steering angle δ₁ (°)" label="Cost contours over two steering angles, and the square that the limit allows" v-slot="{ X, Y, trace }">
      <rect class="allowed" :x="X(-limit)" :y="Y(limit)" :width="X(limit) - X(-limit)" :height="Y(-limit) - Y(limit)" />
      <path v-for="level in [0.1, 0.4, 0.9, 1.6, 2.5, 3.6]" :key="level" class="line muted thin" :d="trace(contour(level))" />
      <path v-if="active" class="line green thin dashed" :d="trace(contour(excess(best)))" />
      <circle class="line ink" :cx="X(free[0])" :cy="Y(free[1])" r="5" />
      <Label :x="X(free[0]) + 10" :y="Y(free[1]) + 18" anchor="start" text="no limit" />
      <template v-if="active">
        <circle class="fill-red" :cx="X(clipped[0])" :cy="Y(clipped[1])" r="6" />
        <circle class="fill-green" :cx="X(best[0])" :cy="Y(best[1])" r="6" />
        <Label :x="X(clipped[0]) + 10" :y="Y(clipped[1]) - 8" anchor="start" text="clipped" color="red" />
        <Label :x="X(best[0]) - 10" :y="Y(best[1]) - 8" anchor="end" text="best" color="green" />
      </template>
    </Plot>
    <template #caption>Every point is a plan of two steering angles. The gray ellipses connect plans of equal cost. Only plans in the shaded square respect the limit.</template>
  </Demo>
</template>

<style scoped>
.allowed { fill: var(--map-path); opacity: 0.14; }
</style>
