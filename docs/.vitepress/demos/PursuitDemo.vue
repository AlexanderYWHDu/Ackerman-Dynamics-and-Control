<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE, moveArc } from '../sim/bicycle.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { DEG, format, pathThrough } from './geometry.js'

const lookahead = ref(0.8)
const offset = ref(-25)
const heading = ref(0)
const SCALE = 210
const X = (x) => 80 + SCALE * x
const Y = (y) => 160 - SCALE * y

const y0 = computed(() => offset.value / 100)
const goalX = computed(() => Math.sqrt(lookahead.value ** 2 - y0.value ** 2))
const alpha = computed(() => Math.atan2(-y0.value, goalX.value) - heading.value * DEG)
const kappa = computed(() => (2 * Math.sin(alpha.value)) / lookahead.value)
const wanted = computed(() => Math.atan(EXAMPLE.L * kappa.value))
const steer = computed(() => Math.max(-EXAMPLE.maxSteer, Math.min(EXAMPLE.maxSteer, wanted.value)))
const arc = computed(() => {
  const start = { x: 0, y: y0.value, psi: heading.value * DEG }
  const length = Math.abs(alpha.value) < 1e-9 ? lookahead.value : (lookahead.value * alpha.value) / Math.sin(alpha.value)
  return pathThrough(Array.from({ length: 41 }, (_, i) => { const ds = (length * i) / 40; const p = moveArc(start, ds, kappa.value * ds); return [X(p.x), Y(p.y)] }))
})
const values = computed(() => [
  ['Angle to the goal α', `${format(alpha.value / DEG)}°`],
  ['Turning radius', Math.abs(kappa.value) < 1e-6 ? 'straight' : `${format(1 / Math.abs(kappa.value), 2)} m`],
  ['Steering angle δ', `${format(wanted.value / DEG)}°${Math.abs(wanted.value) > EXAMPLE.maxSteer + 1e-9 ? ' (limit is 30°)' : ''}`]
])
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="lookahead" label="Lookahead distance" :text="`${format(lookahead, 2)} m`" :min="0.4" :max="1.6" :step="0.05" />
      <Slider v-model="offset" label="Car left of the path" :text="`${format(offset, 0)} cm`" :min="-35" :max="35" :step="1" />
      <Slider v-model="heading" label="Heading of the car" :text="`${format(heading, 0)}°`" :min="-45" :max="45" :step="1" />
    </template>
    <svg viewBox="0 0 480 320" role="img" aria-label="Top view of a car, the lookahead circle around its rear axle, and the arc to the goal point">
      <line class="line muted dashed" x1="0" :y1="Y(0)" x2="480" :y2="Y(0)" />
      <circle class="line muted thin" :cx="X(0)" :cy="Y(y0)" :r="SCALE * lookahead" />
      <TopCar :transform="`translate(${X(0)} ${Y(y0)}) scale(${SCALE} ${-SCALE}) rotate(${heading})`" :steer="steer" />
      <path class="line green" :d="arc" />
      <circle class="fill-ink" :cx="X(0)" :cy="Y(y0)" r="4" />
      <circle class="fill-red" :cx="X(goalX)" :cy="Y(0)" r="6" />
      <Label :x="X(goalX) + 10" :y="Y(0) + (y0 > 0 ? 22 : -12)" anchor="start" text="goal" color="red" />
    </svg>
    <template #caption>Dashed: the path. The gray circle has the lookahead distance as its radius. Green: the arc on which the car would reach the goal if the steering stayed as it is.</template>
  </Demo>
</template>
