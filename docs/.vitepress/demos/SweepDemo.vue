<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE } from '../sim/bicycle.js'
import { sweptRadii } from '../sim/planning.js'
import { BODY } from '../sim/search.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { DEG, format } from './geometry.js'

const steer = ref(30)
const angle = ref(25)
const S = 215
const [CX, CY] = [130, 258]
const R = computed(() => EXAMPLE.L / Math.tan(steer.value * DEG))
const radii = computed(() => sweptRadii(R.value, BODY))
const at = (r, degrees) => [CX + S * r * Math.cos(degrees * DEG), CY - S * r * Math.sin(degrees * DEG)]
const arc = (r) => { const [a, b] = [at(r, 0), at(r, 110)]; return `M${a}A${S * r} ${S * r} 0 0 0 ${b}` }
const ring = computed(() => {
  const { inner, outer } = radii.value
  const [a, b, c, d] = [at(outer, 0), at(outer, 110), at(inner, 110), at(inner, 0)]
  return `M${a}A${S * outer} ${S * outer} 0 0 0 ${b}L${c}A${S * inner} ${S * inner} 0 0 1 ${d}Z`
})
const rear = computed(() => at(R.value, angle.value))
const corner = computed(() => at(radii.value.outer, angle.value + Math.atan2(BODY.length - BODY.rear, R.value + BODY.width / 2) / DEG))
const side = computed(() => at(radii.value.inner, angle.value))
const cm = (v) => `${format(100 * v, 0)} cm`
const values = computed(() => [
  ['Turning radius R', cm(R.value)], ['Inner radius', cm(radii.value.inner)], ['Outer radius', cm(radii.value.outer)],
  ['Width of the strip', `${cm(radii.value.outer - radii.value.inner)} (car: ${cm(BODY.width)})`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="steer" label="Steering angle" :text="`${steer}°`" :min="20" :max="30" :step="1" />
      <Slider v-model="angle" label="Drive the car" :text="`${angle}°`" :min="0" :max="80" :step="1" />
    </template>
    <svg viewBox="0 0 480 288" role="img" aria-label="Top view of a turning car and the ring-shaped strip that it covers">
      <path class="strip" :d="ring" />
      <path class="line red thin" :d="arc(radii.inner) + arc(radii.outer)" />
      <path class="line muted dashed" :d="arc(R)" />
      <path class="line ink thin" :d="`M${CX} ${CY}L${rear}`" />
      <path class="line red thin dashed" :d="`M${CX} ${CY}L${corner}`" />
      <TopCar :transform="`translate(${rear[0]} ${rear[1]}) scale(${S} ${-S}) rotate(${angle + 90})`" :steer="steer * DEG" />
      <circle v-for="(p, i) in [side, corner]" :key="i" class="fill-red" :cx="p[0]" :cy="p[1]" r="5" />
      <circle class="fill-ink" :cx="CX" :cy="CY" r="4" />
      <Label :x="CX - 8" :y="CY + 20" text="ICR" />
    </svg>
    <template #caption>Red dots: the nearest and the farthest point of the car. They limit the strip that the car needs. Dashed gray: the path of the rear axle.</template>
  </Demo>
</template>

<style scoped>
.strip { fill: var(--map-laser); fill-opacity: 0.1; }
</style>
