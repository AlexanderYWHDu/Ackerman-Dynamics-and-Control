<script setup>
import { computed, ref } from 'vue'
import { EXAMPLE, steeringGeometry } from '../sim/bicycle.js'
import Demo from './Demo.vue'
import Label from './Label.vue'
import Slider from './Slider.vue'
import TopCar from './TopCar.vue'
import { DEG, format } from './geometry.js'

const { L, W } = EXAMPLE
const SCALE = 180
const ORIGIN = [240, 215]
// The car faces up: body x goes up and body y to the left
const place = (a, b) => [ORIGIN[0] - SCALE * b, ORIGIN[1] - SCALE * a]

const degrees = ref(26)
const geometry = computed(() => steeringGeometry(degrees.value * DEG))
const straight = computed(() => !Number.isFinite(geometry.value.R))
const center = computed(() => place(0, straight.value ? 1000 : geometry.value.R))
const visible = computed(() => center.value[0] > 12 && center.value[0] < 468)
const wheels = [[0, W / 2], [0, -W / 2], [L, W / 2], [L, -W / 2]]
const axes = computed(() => wheels.map(([a, b]) => {
  const from = place(a, b)
  return { from, to: straight.value ? place(a, b + 1000) : center.value, radius: Math.hypot(from[0] - center.value[0], from[1] - center.value[1]) }
}))
const values = computed(() => {
  const { R, curvature, left, right } = geometry.value
  return [
    ['Turning radius R', straight.value ? 'infinite' : `${format(R, 2)} m`],
    ['Curvature κ', `${format(curvature, 2)} 1/m`],
    ['Left wheel', `${format(left / DEG)}°`],
    ['Right wheel', `${format(right / DEG)}°`]
  ]
})
</script>

<template>
  <Demo :values="values">
    <template #controls>
      <Slider v-model="degrees" label="Steering angle δ" :text="`${format(degrees, 0)}°`" :min="-30" :max="30" :step="1" />
    </template>
    <svg viewBox="0 40 480 280" role="img" aria-label="Top view of the car. The axes of all four wheels meet at the turning center.">
      <template v-if="!straight">
        <circle v-for="(a, i) in axes" :key="i" class="line muted thin" :cx="center[0]" :cy="center[1]" :r="a.radius" />
        <circle class="line green" :cx="center[0]" :cy="center[1]" :r="Math.abs(geometry.R) * SCALE" />
      </template>
      <line v-else class="line green" :x1="ORIGIN[0]" :x2="ORIGIN[0]" y1="0" y2="320" />
      <line v-for="(a, i) in axes" :key="`l${i}`" class="line red thin" :x1="a.from[0]" :y1="a.from[1]" :x2="a.to[0]" :y2="a.to[1]" />
      <TopCar :steer="degrees * DEG" :transform="`matrix(0 ${-SCALE} ${-SCALE} 0 ${ORIGIN[0]} ${ORIGIN[1]})`" />
      <circle class="fill-green" :cx="ORIGIN[0]" :cy="ORIGIN[1]" r="4.5" />
      <template v-if="visible">
        <circle class="fill-red" :cx="center[0]" :cy="center[1]" r="6" />
        <Label :x="center[0]" :y="center[1] + 26" text="ICR" color="red" />
      </template>
      <Label v-else-if="!straight" :x="geometry.R > 0 ? 8 : 472" :y="250" :anchor="geometry.R > 0 ? 'start' : 'end'" text="ICR is outside the picture" color="red" />
    </svg>
    <template #caption>
      Red: the axis of each wheel. Where they meet is the turning center, the ICR. Green: the path of the rear-axle center. Gray: the paths of the wheels.
    </template>
  </Demo>
</template>
