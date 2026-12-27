<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE, brushForce, frontLoad } from '../sim/bicycle.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Plot from './Plot.vue'
import Slider from './Slider.vue'
import { DEG, format } from './geometry.js'

const C = EXAMPLE.Cf
const Fz = frontLoad(EXAMPLE)
const LENGTH = 40 // contact patch in mm
const half = LENGTH / 2
const stiffness = C / (2 * half * half) // N/mm²

const slip = ref(5)
const mu = ref(1)
const range = Array.from({ length: 81 }, (_, i) => (LENGTH * i) / 80)
const elastic = (xi) => stiffness * xi * Math.tan(slip.value * DEG)
const limit = (xi) => ((mu.value * 3 * Fz) / (4 * half ** 3)) * xi * (LENGTH - xi)
const lambda = computed(() => Math.min(1, (C * Math.tan(slip.value * DEG)) / (3 * mu.value * Fz)))
const edge = computed(() => LENGTH * (1 - lambda.value))
const area = (from, to, f) => [[from, 0], ...Array.from({ length: 41 }, (_, i) => { const xi = from + ((to - from) * i) / 40; return [xi, f(xi)] }), [to, 0]]
const force = (deg) => brushForce(deg * DEG, { C, mu: mu.value, Fz })
const curve = computed(() => Array.from({ length: 101 }, (_, i) => [i / 5, force(i / 5)]))
const values = computed(() => [
  ['Side force', `${format(force(slip.value))} N`],
  ['Linear law', `${format(C * slip.value * DEG)} N`],
  ['Friction limit', `${format(mu.value * Fz)} N`],
  ['Patch that slides', `${Math.round(100 * lambda.value)}%`]
])
</script>

<template>
  <Demo :panels="2" :values="values">
    <template #controls>
      <Slider v-model="slip" label="Slip angle α" :text="`${format(slip)}°`" :min="0" :max="20" :step="0.5" />
      <Slider v-model="mu" label="Friction coefficient μ" :text="format(mu)" :min="0.3" :max="1.2" :step="0.1" />
    </template>
    <Plot :x="[0, LENGTH]" :y="[0, 0.8]" x-label="Distance from the leading edge (mm)" y-label="Side force per length (N/mm)" label="Force along the contact patch" v-slot="{ X, trace }">
      <path class="stick" :d="trace(area(0, edge, elastic))" />
      <path class="slide" :d="trace(area(edge, LENGTH, limit))" />
      <path class="line ink thin dashed" :d="trace(range.map((xi) => [xi, limit(xi)]))" />
      <path class="line ink" :d="trace([[0, 0], [LENGTH, elastic(LENGTH)]])" />
      <Label v-if="edge > 9" :x="X(edge / 2 + 2)" :y="205" text="sticks" color="green" />
      <Label v-if="edge < 32" :x="X((edge + LENGTH) / 2)" :y="205" text="slides" color="red" />
    </Plot>
    <Plot :x="[0, 20]" :y="[0, 20]" x-label="Slip angle α (degrees)" y-label="Total side force (N)" label="Side force against slip angle" v-slot="{ X, Y, trace }">
      <path class="line ink thin dashed" :d="trace([[0, mu * Fz], [20, mu * Fz]])" />
      <path class="line muted dashed" :d="trace([[0, 0], [20, C * 20 * DEG]])" />
      <path class="line ink" :d="trace(curve)" />
      <circle class="fill-red" :cx="X(slip)" :cy="Y(force(slip))" r="5.5" />
    </Plot>
    <template #caption>
      Left: the solid line is the force that the bent bristles would need, and the dashed curve is what friction can hold. The colored area is the force that acts.
      Right: that area for every slip angle. Dashed gray: the linear law. Dashed black: the friction limit. The numbers are for the front axle of the example car.
    </template>
  </Demo>
</template>

<style scoped>
.stick { fill: var(--map-path); opacity: 0.35; }
.slide { fill: var(--map-laser); opacity: 0.35; }
</style>
