<script setup>
import Arrow from './Arrow.vue'
import Demo from './Demo.vue'
import Label from './Label.vue'
import TopCar from './TopCar.vue'

// The car heads 12° up. The path rises at 28° and passes to the left of the front axle.
const RAD = Math.PI / 180
const psi = 12 * RAD
const ref = 28 * RAD
const delta = 24
const S = 400
const rear = [118, 268]
const front = [rear[0] + 0.3 * S * Math.cos(psi), rear[1] - 0.3 * S * Math.sin(psi)]
const e = 112
const near = [front[0] - e * Math.sin(ref), front[1] - e * Math.cos(ref)]
const on = (t) => [near[0] + t * Math.cos(ref), near[1] - t * Math.sin(ref)]
const from = (angle, length) => [front[0] + length * Math.cos(angle), front[1] - length * Math.sin(angle)]
const arc = (a, b, r) => { const [p, q] = [from(a, r), from(b, r)]; return `M${p[0]} ${p[1]}A${r} ${r} 0 0 0 ${q[0]} ${q[1]}` }
const steer = psi + delta * RAD
</script>

<template>
  <Demo>
    <svg viewBox="0 6 480 316" role="img" aria-label="Stanley geometry with the cross-track error and the heading error at the front axle">
      <line class="line muted dashed" :x1="on(-150)[0]" :y1="on(-150)[1]" :x2="on(270)[0]" :y2="on(270)[1]" />
      <TopCar :transform="`translate(${rear[0]} ${rear[1]}) scale(${S} ${-S}) rotate(12)`" :steer="delta * RAD" />
      <line class="line muted thin dashed" :x1="front[0]" :y1="front[1]" :x2="from(psi, 205)[0]" :y2="from(psi, 205)[1]" />
      <line class="line muted thin dashed" :x1="front[0]" :y1="front[1]" :x2="from(ref, 190)[0]" :y2="from(ref, 190)[1]" />
      <Arrow :from="front" :to="from(steer, 130)" color="green" />
      <line class="line red" :x1="front[0]" :y1="front[1]" :x2="near[0]" :y2="near[1]" />
      <path class="line ink thin" :d="arc(psi, ref, 165)" />
      <path class="line ink thin" :d="arc(psi, steer, 88)" />
      <circle class="fill-ink" :cx="front[0]" :cy="front[1]" r="5" />
      <circle class="fill-red" :cx="near[0]" :cy="near[1]" r="6" />
      <Label :x="near[0] + 6" :y="near[1] + 44" text="e" math color="red" />
      <Label :x="from((psi + ref) / 2, 184)[0]" :y="from((psi + ref) / 2, 184)[1] + 6" text="ψ_e" math />
      <Label :x="from(psi + 7 * RAD, 104)[0]" :y="from(psi + 7 * RAD, 104)[1] + 5" text="δ" math />
      <Label :x="from(steer, 146)[0]" :y="from(steer, 146)[1]" text="v_f" math color="green" />
      <Label :x="near[0] - 10" :y="near[1] - 12" anchor="end" text="nearest point" color="red" />
      <Label :x="from(psi, 180)[0]" :y="from(psi, 180)[1] + 24" text="heading" />
      <Label :x="on(215)[0]" :y="on(215)[1] - 14" anchor="end" text="path" />
    </svg>
    <template #caption>Here the path lies to the left of the front axle and points further to the left than the car, so e and ψₑ are both positive. The thin dashed line at the wheel is parallel to the path. Green: the velocity of the front axle.</template>
  </Demo>
</template>
