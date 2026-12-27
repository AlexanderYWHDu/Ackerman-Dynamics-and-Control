<script setup>
import Demo from './Demo.vue'
import Label from './Label.vue'
import TopCar from './TopCar.vue'

// The front axle is on the path, a circle of radius RP around (CX, CY).
const [CX, CY] = [110, 300]
const RP = 262
const S = 360
const L = 0.3 * S
const RR = Math.sqrt(RP * RP - L * L)
const tilt = (38 * Math.PI) / 180 // direction from the center to the rear axle
const rear = [CX + RR * Math.cos(tilt), CY - RR * Math.sin(tilt)]
const front = [rear[0] - L * Math.sin(tilt), rear[1] - L * Math.cos(tilt)]
const circle = (r, a, b) => `M${CX + r * Math.cos(a)} ${CY - r * Math.sin(a)}A${r} ${r} 0 0 0 ${CX + r * Math.cos(b)} ${CY - r * Math.sin(b)}`
</script>

<template>
  <Demo>
    <svg viewBox="0 10 480 304" role="img" aria-label="Right triangle formed by the turning center, the rear axle and the front axle">
      <path class="line muted dashed" :d="circle(RP, 0.02, 1.62)" />
      <path class="line green thin" :d="circle(RR, 0.02, 1.62)" />
      <TopCar :transform="`translate(${rear[0]} ${rear[1]}) scale(${S} ${-S}) rotate(${90 + 38})`" :steer="Math.atan(L / RR)" />
      <path class="line ink" :d="`M${CX} ${CY}L${rear[0]} ${rear[1]}L${front[0]} ${front[1]}Z`" />
      <circle class="fill-ink" :cx="CX" :cy="CY" r="5" />
      <circle class="fill-red" :cx="front[0]" :cy="front[1]" r="6" />
      <circle class="fill-green" :cx="rear[0]" :cy="rear[1]" r="6" />
      <Label :x="CX + 118" :y="CY - 68" text="R_r" math />
      <Label :x="CX + 72" :y="CY - 150" text="R_p" math />
      <Label :x="(rear[0] + front[0]) / 2 - 12" :y="(rear[1] + front[1]) / 2 + 14" text="L" math />
      <Label :x="CX - 10" :y="CY - RP - 10" anchor="start" text="path" />
      <Label :x="CX + 22" :y="CY + 6" anchor="start" text="turning center" />
    </svg>
    <template #caption>The front axle (red) follows the path. The rear axle (green) moves on a smaller circle.</template>
  </Demo>
</template>
