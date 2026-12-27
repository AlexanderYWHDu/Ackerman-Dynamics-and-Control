<script setup>
import { computed, ref } from 'vue'
import { circles } from '../sim/planning.js'
import { BODY } from '../sim/search.js'
import Demo from './Demo.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { format } from './geometry.js'

const n = ref(3)
const SCALE = 520
const cover = computed(() => circles(n.value, BODY))
const values = computed(() => [
  ['Radius', `${format(100 * cover.value.radius)} cm`],
  ['Extra space left and right', `${format(100 * (cover.value.radius - BODY.width / 2))} cm`],
  ['Extra space at front and rear', `${format(100 * (cover.value.radius - BODY.length / n.value / 2))} cm`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls><Slider v-model="n" label="Number of circles" :text="String(n)" :min="1" :max="6" :step="1" /></template>
    <svg viewBox="0 0 480 270" role="img" aria-label="Top view of the car covered by equal circles">
      <g :transform="`translate(${240 - SCALE * 0.15} 135) scale(${SCALE} ${-SCALE})`">
        <circle v-for="c in cover.centers" :key="c" class="cover" :cx="c" cy="0" :r="cover.radius" />
        <TopCar />
        <rect class="box" :x="-BODY.rear" :y="-BODY.width / 2" :width="BODY.length" :height="BODY.width" />
        <path class="box" :d="cover.centers.slice(1).map((c) => `M${c - BODY.length / n / 2} ${-BODY.width / 2}v${BODY.width}`).join('')" />
        <circle v-for="c in cover.centers" :key="`c${c}`" class="fill-red" :cx="c" cy="0" r="0.008" />
      </g>
    </svg>
    <template #caption>The dashed box is 42 cm long and 24 cm wide and contains the bumpers, and the wheels when they point straight. It is cut into equal pieces, and each circle goes through the corners of one piece.</template>
  </Demo>
</template>

<style scoped>
.cover { fill: var(--map-laser); fill-opacity: 0.1; stroke: var(--map-laser); stroke-width: 0.004; }
.box { fill: none; stroke: var(--vp-c-text-2); stroke-width: 0.003; stroke-dasharray: 0.012 0.01; }
</style>
