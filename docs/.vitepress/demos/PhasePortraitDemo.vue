<script setup>
import { computed, reactive } from 'vue'
import { apply, eigenvalues, expm } from '../sim/linear.js'
import Demo from './Demo.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { format } from './geometry.js'

const p = reactive({ kind: 'complex', sigma: -0.4, omega: 2, first: -0.5, second: -2 })
// Directions of the eigenvectors in the case of two real eigenvalues
const [V1, V2] = [[1, 0.35], [-0.45, 1]]

const A = computed(() => {
  if (p.kind === 'complex') return [[p.sigma, -p.omega], [p.omega, p.sigma]]
  const det = V1[0] * V2[1] - V2[0] * V1[1]
  const entry = (i, j) => {
    const inverse = [[V2[1] / det, -V2[0] / det], [-V1[1] / det, V1[0] / det]]
    return V1[i] * p.first * inverse[0][j] + V2[i] * p.second * inverse[1][j]
  }
  return [[entry(0, 0), entry(0, 1)], [entry(1, 0), entry(1, 1)]]
})
const poles = computed(() => eigenvalues(A.value))
const run = (x0, time, n = 160) => Array.from({ length: n + 1 }, (_, i) => apply(expm(A.value, (time * i) / n), x0))
const starts = Array.from({ length: 12 }, (_, i) => [1.7 * Math.cos((i * Math.PI) / 6 + 0.2), 1.7 * Math.sin((i * Math.PI) / 6 + 0.2)])
const flows = computed(() => starts.map((s) => run(s, 5)))
const START = [1.6, 0.5]
const main = computed(() => run(START, 5))
const inTime = computed(() => run(START, 5).map(([x], i) => [(5 * i) / 160, x]))
const verdict = computed(() => {
  const largest = poles.value[0].re
  if (Math.abs(largest) < 1e-9) return 'On the boundary: does not decay'
  return largest < 0 ? 'Stable: every solution decays' : 'Unstable: solutions grow'
})
const matrix = computed(() => A.value.map((row) => row.map((v) => format(v, 2)).join('  ')).join('  ;  '))
</script>

<template>
  <Demo :panels="3" :values="[['Matrix A, row by row', matrix], ['Result', verdict]]">
    <template #controls>
      <label class="choice">Eigenvalues
        <select v-model="p.kind"><option value="complex">Complex pair σ ± jω</option><option value="real">Two real values</option></select>
      </label>
      <template v-if="p.kind === 'complex'">
        <Slider v-model="p.sigma" label="Real part σ" :text="format(p.sigma)" :min="-2" :max="1" :step="0.1" />
        <Slider v-model="p.omega" label="Imaginary part ω" :text="format(p.omega)" :min="0.2" :max="5" :step="0.1" />
      </template>
      <template v-else>
        <Slider v-model="p.first" label="λ₁" :text="format(p.first)" :min="-3" :max="1" :step="0.1" />
        <Slider v-model="p.second" label="λ₂" :text="format(p.second)" :min="-3" :max="1" :step="0.1" />
      </template>
    </template>
    <Plot :width="240" :height="230" :x="[-3.2, 1.6]" :y="[-5.4, 5.4]" x-label="Real part" y-label="Eigenvalues of A" label="Eigenvalues in the complex plane" v-slot="{ X, Y, y }">
      <rect class="stable" :x="X(-9)" :y="Y(y[1])" :width="X(0) - X(-9)" :height="Y(y[0]) - Y(y[1])" />
      <g v-for="(e, i) in poles" :key="i" class="line red">
        <path :d="`M${X(e.re) - 6} ${Y(e.im) - 6}l12 12m0 -12l-12 12`" />
      </g>
    </Plot>
    <Plot equal :width="240" :height="230" :x="[-2, 2]" :y="[-2, 2]" x-label="State x₁" y-label="State x₂" label="Solutions in the plane of the two states" v-slot="{ X, Y, trace }">
      <template v-if="p.kind === 'real'">
        <path v-for="([a, b], i) in [V1, V2]" :key="i" class="line ink thin dashed" :d="trace([[-4 * a, -4 * b], [4 * a, 4 * b]])" />
      </template>
      <path v-for="(f, i) in flows" :key="`f${i}`" class="line muted thin" :d="trace(f)" />
      <path class="line green" :d="trace(main)" />
      <circle class="fill-green" :cx="X(START[0])" :cy="Y(START[1])" r="4.5" />
    </Plot>
    <Plot :width="240" :height="230" :x="[0, 5]" :y="[-2, 2]" x-label="Time (s)" y-label="State x₁" label="First state over time" v-slot="{ trace }">
      <path class="line green" :d="trace(inTime)" />
    </Plot>
    <template #caption>
      Left: the eigenvalues, with the stable half-plane shaded. Middle: solutions from many starting points, and one of them in green from its dot.
      Right: the green solution over time. Move σ through zero and watch the spiral turn around. For two real values, the dashed lines are the eigenvectors.
    </template>
  </Demo>
</template>

<style scoped>
.stable { fill: var(--map-path); opacity: 0.12; }
</style>
